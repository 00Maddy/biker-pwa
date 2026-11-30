import Peer from 'peerjs';
import { VoiceIntercomService } from './voiceIntercom';

// Formation Roles for Squads
const ALL_ROLES = ['leader', 'rider', 'mid', 'sweep', 'marshal', 'scout', 'photo'];

export class PeerSyncService {
  constructor() {
    this.peer = null;
    this.connections = new Map(); // peerId -> DataConnection
    this.voiceIntercom = null;
    this.onRiderUpdate = null;
    this.onSignalReceived = null;
    this.onSpeakingChange = null;
    this.onRouteUpdate = null;
    this.onStatusChange = null;
    this.currentRoom = null;
    this.myPeerId = null;
    this.myRole = null;
    this.myInfo = null;
    this.riders = new Map();
    this.heartbeatTimer = null;
    this.scanTimer = null;
    this.lastLocation = null;
    this.knownPeers = new Set();
  }

  init(roomCode, myInfo, callbacks) {
    this.currentRoom = roomCode.trim().toUpperCase();
    this.myInfo = myInfo;
    this.myRole = (myInfo.role || 'Rider').toLowerCase();
    this.onRiderUpdate = callbacks.onRiderUpdate;
    this.onSignalReceived = callbacks.onSignalReceived;
    this.onSpeakingChange = callbacks.onSpeakingChange;
    this.onRouteUpdate = callbacks.onRouteUpdate;
    this.onStatusChange = callbacks.onStatusChange;

    const sanitizedRoom = this.currentRoom.replace(/[^A-Z0-9_-]/gi, '');
    const cleanName = (myInfo.name || 'rider').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 8);
    
    // Stable unique session hash per device
    let sessionHash = sessionStorage.getItem('bikerwala_peer_hash');
    if (!sessionHash) {
      sessionHash = Math.random().toString(36).substring(2, 6);
      sessionStorage.setItem('bikerwala_peer_hash', sessionHash);
    }

    // Unique Peer ID allowing unlimited squad members
    this.myPeerId = `moto-${sanitizedRoom}-${cleanName}-${sessionHash}`;

    this.onStatusChange?.('CONNECTING');

    // Multi-STUN configuration for resilient mobile 4G/5G connections
    this.peer = new Peer(this.myPeerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun.services.mozilla.com' },
          { urls: 'stun:global.stun.twilio.com:3478' }
        ]
      }
    });

    this.peer.on('open', (id) => {
      this.myPeerId = id;
      this.onStatusChange?.('SEARCHING');

      // Initialize Voice Intercom Mesh
      this.voiceIntercom = new VoiceIntercomService(
        this.peer,
        (speakingMap) => {
          this.onSpeakingChange?.(speakingMap);
          const amSpeaking = speakingMap.get(this.myPeerId) || false;
          this.broadcastVoiceActivity(amSpeaking);
        },
        callbacks.onVoiceStatusChange
      );

      // Store own rider profile
      this.riders.set(id, {
        id,
        isSelf: true,
        ...this.myInfo,
        lastSeen: Date.now()
      });
      this.notifyRiders();

      // Begin continuous auto-discovery heartbeat to find the other 2 squad roles
      this.startMeshScanner(sanitizedRoom);
    });

    // Listen for incoming peer connections from squad friends
    this.peer.on('connection', (conn) => {
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      // Peer ID taken error occurs if duplicate role selected
      if (err.type === 'unavailable-id') {
        console.warn('Role slot already occupied in this room');
        this.onStatusChange?.('ROLE_OCCUPIED');
      } else {
        console.warn('Peer error notice:', err);
      }
    });
  }

  // Direct connection to a newly discovered squad peer (discovered via Firestore cloud sync or QR/link)
  connectDirect(targetPeerId) {
    if (!targetPeerId || targetPeerId === this.myPeerId) return;
    this.knownPeers.add(targetPeerId);

    if (!this.peer || this.peer.destroyed) return;

    const existingConn = this.connections.get(targetPeerId);
    if (!existingConn || !existingConn.open) {
      try {
        const conn = this.peer.connect(targetPeerId, { reliable: true });
        this.setupConnection(conn);
      } catch (e) {
        console.warn('connectDirect attempt error:', e);
      }
    }
  }

  // Continuously scans and reconnects to all known squad peers in the room
  startMeshScanner(sanitizedRoom) {
    if (this.scanTimer) clearInterval(this.scanTimer);

    const tryConnectOthers = () => {
      if (!this.peer || this.peer.destroyed) return;

      // Reconnect to all discovered squad peers
      this.knownPeers.forEach((targetPeerId) => {
        if (targetPeerId !== this.myPeerId) {
          const existingConn = this.connections.get(targetPeerId);
          if (!existingConn || !existingConn.open) {
            try {
              const conn = this.peer.connect(targetPeerId, { reliable: true });
              this.setupConnection(conn);
            } catch (e) {}
          }
        }
      });
    };

    tryConnectOthers();
    this.scanTimer = setInterval(tryConnectOthers, 3000);
  }

  setupConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      this.updateConnectionStatus();

      // Immediately send our identity & position
      conn.send({
        type: 'HELLO',
        sender: this.myPeerId,
        info: {
          ...this.myInfo,
          ...this.lastLocation
        }
      });

      // Start voice audio call if voice is active
      if (this.voiceIntercom?.isActive) {
        this.voiceIntercom.callRider(conn.peer);
      }
    });

    conn.on('data', (data) => {
      this.handleIncomingData(conn.peer, data);
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.voiceIntercom?.cleanupRider(conn.peer);
      this.updateConnectionStatus();

      if (this.riders.has(conn.peer)) {
        const r = this.riders.get(conn.peer);
        r.isOffline = true;
        this.notifyRiders();
      }
    });

    conn.on('error', (err) => {
      // Quietly ignore connection errors while searching for peers
    });
  }

  updateConnectionStatus() {
    let openCount = 0;
    this.connections.forEach((conn) => {
      if (conn.open) openCount++;
    });

    if (openCount === 0) {
      this.onStatusChange?.('SEARCHING');
    } else if (openCount === 1) {
      this.onStatusChange?.('CONNECTED_1');
    } else {
      this.onStatusChange?.('CONNECTED_ALL');
    }
  }

  handleIncomingData(senderId, data) {
    if (!data || !data.type) return;

    if (data.type === 'HELLO' || data.type === 'LOCATION_UPDATE') {
      const existing = this.riders.get(senderId) || {};
      this.riders.set(senderId, {
        ...existing,
        ...data.info,
        id: senderId,
        isSelf: false,
        isOffline: false,
        lastSeen: Date.now()
      });
      this.notifyRiders();

      // Connect voice if not yet calling
      if (data.type === 'HELLO' && this.voiceIntercom?.isActive) {
        this.voiceIntercom.callRider(senderId);
      }
    } else if (data.type === 'SIGNAL') {
      this.onSignalReceived?.(data.signal);
    } else if (data.type === 'ROUTE_UPDATE') {
      this.onRouteUpdate?.(data.route);
    } else if (data.type === 'VOICE_ACTIVITY') {
      this.voiceIntercom?.setRemoteSpeaking(senderId, data.speaking);
    }
  }

  broadcastVoiceActivity(speaking) {
    const payload = {
      type: 'VOICE_ACTIVITY',
      sender: this.myPeerId,
      speaking
    };
    this.connections.forEach((conn) => {
      if (conn.open) conn.send(payload);
    });
  }

  broadcastLocation(location) {
    this.lastLocation = location;

    if (this.myPeerId) {
      const self = this.riders.get(this.myPeerId) || { id: this.myPeerId, isSelf: true, ...this.myInfo };
      this.riders.set(this.myPeerId, {
        ...self,
        ...location,
        lastSeen: Date.now()
      });
      this.notifyRiders();
    }

    const payload = {
      type: 'LOCATION_UPDATE',
      sender: this.myPeerId,
      info: {
        ...this.myInfo,
        ...location
      }
    };

    this.connections.forEach((conn) => {
      if (conn.open) conn.send(payload);
    });
  }

  broadcastRoute(route) {
    const payload = {
      type: 'ROUTE_UPDATE',
      sender: this.myPeerId,
      route
    };
    this.connections.forEach((conn) => {
      if (conn.open) conn.send(payload);
    });
  }

  broadcastSignal(signalType, note = '') {
    const signal = {
      id: Math.random().toString(36).substring(7),
      type: signalType,
      senderName: this.myInfo?.name || 'Rider',
      role: this.myInfo?.role || 'Rider',
      note,
      timestamp: Date.now()
    };

    this.onSignalReceived?.(signal);

    const payload = {
      type: 'SIGNAL',
      sender: this.myPeerId,
      signal
    };

    this.connections.forEach((conn) => {
      if (conn.open) conn.send(payload);
    });
  }

  injectSimulatedFriends(baseLat, baseLng) {
    const friend1 = {
      id: 'sim-rider-2',
      name: 'Vikram',
      role: 'Sweep',
      color: '#00D2FF',
      lat: baseLat - 0.0035,
      lng: baseLng - 0.002,
      speed: 48,
      heading: 45,
      battery: 84,
      isSelf: false,
      lastSeen: Date.now()
    };

    const friend2 = {
      id: 'sim-rider-3',
      name: 'Rohan',
      role: 'Mid',
      color: '#FFB800',
      lat: baseLat + 0.0028,
      lng: baseLng + 0.0015,
      speed: 54,
      heading: 50,
      battery: 62,
      isSelf: false,
      lastSeen: Date.now()
    };

    this.riders.set(friend1.id, friend1);
    this.riders.set(friend2.id, friend2);
    this.notifyRiders();
  }

  notifyRiders() {
    this.onRiderUpdate?.(new Map(this.riders));
  }

  destroy() {
    if (this.scanTimer) clearInterval(this.scanTimer);
    if (this.voiceIntercom) {
      this.voiceIntercom.destroy();
      this.voiceIntercom = null;
    }
    this.connections.forEach((conn) => conn.close());
    this.connections.clear();
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
