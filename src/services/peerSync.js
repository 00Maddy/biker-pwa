import Peer from 'peerjs';
import { VoiceIntercomService } from './voiceIntercom';

// WebRTC PeerJS Mesh Synchronizer with Group Voice Intercom for the 3 Bikers
export class PeerSyncService {
  constructor() {
    this.peer = null;
    this.connections = new Map(); // peerId -> DataConnection
    this.voiceIntercom = null;
    this.onRiderUpdate = null; // callback(ridersMap)
    this.onSignalReceived = null; // callback(signalData)
    this.onSpeakingChange = null; // callback(speakingMap)
    this.onStatusChange = null; // callback(status)
    this.currentRoom = null;
    this.myPeerId = null;
    this.myInfo = null;
    this.riders = new Map(); // id -> riderData
  }

  // Connect and join a Room
  init(roomCode, myInfo, callbacks) {
    this.onRouteUpdate = callbacks.onRouteUpdate;
    this.currentRoom = roomCode.trim().toUpperCase();
    this.myInfo = myInfo;
    this.onRiderUpdate = callbacks.onRiderUpdate;
    this.onSignalReceived = callbacks.onSignalReceived;
    this.onSpeakingChange = callbacks.onSpeakingChange;
    this.onStatusChange = callbacks.onStatusChange;

    const sanitizedRoom = this.currentRoom.replace(/[^A-Z0-9_-]/gi, '');
    const sanitizedName = myInfo.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 10);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.myPeerId = `moto-${sanitizedRoom}-${sanitizedName}-${randomSuffix}`;

    this.onStatusChange?.('CONNECTING');

    // Create Peer
    this.peer = new Peer(this.myPeerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' }
        ]
      }
    });

    this.peer.on('open', (id) => {
      this.myPeerId = id;
      this.onStatusChange?.('CONNECTED');

      // Initialize Voice Intercom Mesh
      this.voiceIntercom = new VoiceIntercomService(
        this.peer,
        (speakingMap) => {
          this.onSpeakingChange?.(speakingMap);
          // Broadcast our speaking status to other riders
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

      // Connect to other riders
      this.connectToRoomMembers(sanitizedRoom);
    });

    this.peer.on('connection', (conn) => {
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      console.warn('Peer error:', err);
      this.onStatusChange?.('PEER_FALLBACK');
    });
  }

  // Broadcast to known rider peers in the room
  connectToRoomMembers(roomCode) {
    const storageKey = `motosquad_peers_${roomCode}`;
    const known = JSON.parse(localStorage.getItem(storageKey) || '[]');

    if (!known.includes(this.myPeerId)) {
      known.push(this.myPeerId);
      if (known.length > 5) known.shift();
      localStorage.setItem(storageKey, JSON.stringify(known));
    }

    known.forEach((peerId) => {
      if (peerId !== this.myPeerId && !this.connections.has(peerId)) {
        const conn = this.peer.connect(peerId, { reliable: true });
        this.setupConnection(conn);
      }
    });
  }

  connectDirect(peerId) {
    if (!peerId || peerId === this.myPeerId || this.connections.has(peerId)) return;
    const conn = this.peer.connect(peerId, { reliable: true });
    this.setupConnection(conn);
  }

  setupConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);

      // Send our profile and position
      conn.send({
        type: 'HELLO',
        sender: this.myPeerId,
        info: this.myInfo
      });

      // Initiate voice call if voice is active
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
      if (this.riders.has(conn.peer)) {
        const r = this.riders.get(conn.peer);
        r.isOffline = true;
        this.notifyRiders();
      }
    });
  }

  handleIncomingData(senderId, data) {
    if (!data || !data.type) return;

    if (data.type === 'HELLO') {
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

      // Trigger voice call connection
      if (this.voiceIntercom?.isActive) {
        this.voiceIntercom.callRider(senderId);
      }
    } else if (data.type === 'LOCATION_UPDATE') {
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
      if (conn.open) {
        conn.send(payload);
      }
    });
  }

  broadcastLocation(location) {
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
      if (conn.open) {
        conn.send(payload);
      }
    });
  }

  broadcastRoute(route) {
    const payload = {
      type: 'ROUTE_UPDATE',
      sender: this.myPeerId,
      route
    };
    this.connections.forEach((conn) => {
      if (conn.open) {
        conn.send(payload);
      }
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
      if (conn.open) {
        conn.send(payload);
      }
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
