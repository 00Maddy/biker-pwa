import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  collection,
  onSnapshot,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';

// Centralized Cloud Sync Service for Multi-Day Trips, Cloud Telemetry, and Archive
export class CloudSyncService {
  constructor() {
    this.app = null;
    this.db = null;
    this.isConfigured = false;
    this.isConnected = false;
    this.roomCode = null;
    this.riderId = null;
    this.unsubRiders = null;
    this.unsubSignals = null;
    this.offlineQueue = [];
    this.onRidersUpdate = null;
    this.onSignalUpdate = null;
    this.onStatusChange = null;

    this.initFromSavedConfig();

    // Auto-flush queue when connection is restored
    window.addEventListener('online', () => this.flushOfflineQueue());
  }

  // Load Firebase config from localStorage if provided by user
  initFromSavedConfig() {
    try {
      const saved = localStorage.getItem('motosquad_firebase_config');
      if (saved) {
        const config = JSON.parse(saved);
        this.configureFirebase(config);
      }
    } catch (e) {
      console.warn('Firebase config parse error:', e);
    }
  }

  // Configure Firebase with user's project credentials
  configureFirebase(config) {
    if (!config || !config.apiKey || !config.projectId) return false;

    try {
      if (getApps().length === 0) {
        this.app = initializeApp(config);
      } else {
        this.app = getApps()[0];
      }
      this.db = getFirestore(this.app);
      this.isConfigured = true;
      localStorage.setItem('motosquad_firebase_config', JSON.stringify(config));
      this.onStatusChange?.('CONFIGURED');
      return true;
    } catch (err) {
      console.warn('Firebase initialization error:', err);
      this.isConfigured = false;
      this.onStatusChange?.('ERROR');
      return false;
    }
  }

  // Connect to room in cloud
  connectRoom(roomCode, riderId, callbacks) {
    this.roomCode = roomCode.trim().toUpperCase();
    this.riderId = riderId;
    this.onRidersUpdate = callbacks.onRidersUpdate;
    this.onSignalUpdate = callbacks.onSignalUpdate;
    this.onStatusChange = callbacks.onStatusChange;

    if (!this.isConfigured || !this.db) {
      this.onStatusChange?.('NOT_CONFIGURED');
      return;
    }

    try {
      // 1. Subscribe to Live Riders in room
      const ridersRef = collection(this.db, 'rooms', this.roomCode, 'riders');
      this.unsubRiders = onSnapshot(
        ridersRef,
        (snapshot) => {
          this.isConnected = true;
          this.onStatusChange?.('CONNECTED');
          const ridersMap = new Map();
          snapshot.forEach((docSnap) => {
            ridersMap.set(docSnap.id, docSnap.data());
          });
          this.onRidersUpdate?.(ridersMap);
        },
        (error) => {
          console.warn('Cloud riders sync notice:', error);
          this.isConnected = false;
          this.onStatusChange?.('OFFLINE_QUEUEING');
        }
      );

      // 2. Subscribe to Live Signals
      const signalsRef = collection(this.db, 'rooms', this.roomCode, 'signals');
      const qSignals = query(signalsRef, orderBy('timestamp', 'desc'), limit(1));
      this.unsubSignals = onSnapshot(qSignals, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data();
            // Ignore older signals (> 20 sec)
            if (Date.now() - (data.timestamp || 0) < 20000) {
              this.onSignalUpdate?.(data);
            }
          }
        });
      });
    } catch (err) {
      console.warn('Room connection error:', err);
      this.onStatusChange?.('OFFLINE_QUEUEING');
    }
  }

  // Sync rider's current telemetry to cloud
  async syncLocation(locationData) {
    if (!this.roomCode || !this.riderId) return;

    const payload = {
      ...locationData,
      updatedAt: Date.now()
    };

    if (!this.isConfigured || !this.db || !navigator.onLine) {
      // Queue offline for flushing when 4G returns
      this.offlineQueue.push({ type: 'LOCATION', payload });
      if (this.offlineQueue.length > 50) this.offlineQueue.shift();
      return;
    }

    try {
      const riderDocRef = doc(this.db, 'rooms', this.roomCode, 'riders', this.riderId);
      await setDoc(riderDocRef, payload, { merge: true });
    } catch (e) {
      this.offlineQueue.push({ type: 'LOCATION', payload });
    }
  }

  // Broadcast a quick action signal to the cloud
  async sendSignal(signal) {
    if (!this.roomCode) return;

    const payload = {
      ...signal,
      timestamp: Date.now()
    };

    if (!this.isConfigured || !this.db || !navigator.onLine) {
      this.offlineQueue.push({ type: 'SIGNAL', payload });
      return;
    }

    try {
      const signalsCol = collection(this.db, 'rooms', this.roomCode, 'signals');
      await addDoc(signalsCol, payload);
    } catch (e) {
      this.offlineQueue.push({ type: 'SIGNAL', payload });
    }
  }

  // Archive a completed day ride to Centralized Cloud
  async archiveDayTrip(tripData) {
    const tripRecord = {
      ...tripData,
      savedAt: new Date().toISOString(),
      roomCode: this.roomCode || 'GENERAL'
    };

    // Save to local archive always
    const localHistory = JSON.parse(localStorage.getItem('motosquad_cloud_trips_local') || '[]');
    localHistory.unshift(tripRecord);
    localStorage.setItem('motosquad_cloud_trips_local', JSON.stringify(localHistory.slice(0, 30)));

    if (this.isConfigured && this.db && this.roomCode) {
      try {
        const tripsCol = collection(this.db, 'rooms', this.roomCode, 'trips');
        await addDoc(tripsCol, tripRecord);
        return true;
      } catch (err) {
        console.warn('Cloud trip archive error:', err);
      }
    }
    return false;
  }

  // Fetch all archived multi-day trips for this room
  async fetchArchivedTrips() {
    const localHistory = JSON.parse(localStorage.getItem('motosquad_cloud_trips_local') || '[]');

    if (!this.isConfigured || !this.db || !this.roomCode) {
      return localHistory;
    }

    try {
      const tripsCol = collection(this.db, 'rooms', this.roomCode, 'trips');
      const q = query(tripsCol, orderBy('savedAt', 'desc'), limit(30));
      const snap = await getDocs(q);
      const cloudTrips = [];
      snap.forEach((d) => cloudTrips.push({ id: d.id, ...d.data() }));

      return cloudTrips.length > 0 ? cloudTrips : localHistory;
    } catch (e) {
      return localHistory;
    }
  }

  // Flush offline queue when network is restored
  async flushOfflineQueue() {
    if (!this.isConfigured || !this.db || this.offlineQueue.length === 0) return;

    const queue = [...this.offlineQueue];
    this.offlineQueue = [];

    for (const item of queue) {
      try {
        if (item.type === 'LOCATION') {
          const riderDocRef = doc(this.db, 'rooms', this.roomCode, 'riders', this.riderId);
          await setDoc(riderDocRef, item.payload, { merge: true });
        } else if (item.type === 'SIGNAL') {
          const signalsCol = collection(this.db, 'rooms', this.roomCode, 'signals');
          await addDoc(signalsCol, item.payload);
        }
      } catch (e) {}
    }
  }

  disconnect() {
    if (this.unsubRiders) this.unsubRiders();
    if (this.unsubSignals) this.unsubSignals();
    this.isConnected = false;
  }
}

export const cloudSync = new CloudSyncService();
