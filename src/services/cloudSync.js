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
  deleteDoc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { getActiveFirebaseConfig } from '../config/firebase.js';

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

  // Load Firebase config
  initFromSavedConfig() {
    try {
      const config = getActiveFirebaseConfig();
      if (config && config.apiKey) {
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
      localStorage.setItem('bikerwala_firebase_config', JSON.stringify(config));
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
    this.disconnect();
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
    const roomCode = this.roomCode;
    const riderId = this.riderId;

    const payload = {
      ...locationData,
      updatedAt: Date.now()
    };

    if (!this.isConfigured || !this.db || !navigator.onLine) {
      // Queue offline for flushing when 4G returns
      this.offlineQueue.push({ type: 'LOCATION', payload, roomCode, riderId });
      if (this.offlineQueue.length > 50) this.offlineQueue.shift();
      return;
    }

    try {
      const riderDocRef = doc(this.db, 'rooms', roomCode, 'riders', riderId);
      await setDoc(riderDocRef, payload, { merge: true });
    } catch (e) {
      this.offlineQueue.push({ type: 'LOCATION', payload, roomCode, riderId });
    }
  }

  // Broadcast a quick action signal to the cloud
  async sendSignal(signal) {
    if (!this.roomCode) return;
    const roomCode = this.roomCode;

    const payload = {
      ...signal,
      timestamp: Date.now()
    };

    if (!this.isConfigured || !this.db || !navigator.onLine) {
      this.offlineQueue.push({ type: 'SIGNAL', payload, roomCode });
      return;
    }

    try {
      const signalsCol = collection(this.db, 'rooms', roomCode, 'signals');
      await addDoc(signalsCol, payload);
    } catch (e) {
      this.offlineQueue.push({ type: 'SIGNAL', payload, roomCode });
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
    const localHistory = JSON.parse(localStorage.getItem('bikerwala_cloud_trips_local') || '[]');
    localHistory.unshift(tripRecord);
    localStorage.setItem('bikerwala_cloud_trips_local', JSON.stringify(localHistory.slice(0, 30)));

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
    const localHistory = JSON.parse(localStorage.getItem('bikerwala_cloud_trips_local') || '[]');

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

  // Schedule an upcoming ride for later to Cloud Firestore
  async scheduleRide(rideData) {
    const scheduledRecord = {
      ...rideData,
      createdAt: new Date().toISOString(),
      roomCode: this.roomCode || 'GENERAL',
      rsvps: rideData.rsvps || [rideData.createdBy || 'Organizer']
    };

    // Save to local cache
    const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const localRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
    localRides.unshift({ id: localId, ...scheduledRecord });
    localStorage.setItem('bikerwala_scheduled_rides', JSON.stringify(localRides));

    if (this.isConfigured && this.db && this.roomCode) {
      try {
        const scheduleCol = collection(this.db, 'rooms', this.roomCode, 'scheduledRides');
        const docRef = await addDoc(scheduleCol, scheduledRecord);
        const latestRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
        localStorage.setItem('bikerwala_scheduled_rides', JSON.stringify(
          latestRides.map((ride) => ride.id === localId ? { ...ride, id: docRef.id } : ride)
        ));
        return { success: true, id: docRef.id, storage: 'cloud' };
      } catch (err) {
        console.warn('Cloud scheduleRide error:', err);
      }
    }
    return { success: true, id: localId, storage: 'local' };
  }

  // Fetch all upcoming scheduled rides for this room
  async fetchScheduledRides() {
    const roomCode = this.roomCode || 'GENERAL';
    const allLocalRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
    const localRides = allLocalRides.filter((ride) => (ride.roomCode || 'GENERAL') === roomCode);

    if (!this.isConfigured || !this.db || !this.roomCode) {
      return localRides;
    }

    try {
      const scheduleCol = collection(this.db, 'rooms', roomCode, 'scheduledRides');
      const q = query(scheduleCol, orderBy('departureTime', 'asc'), limit(20));
      const snap = await getDocs(q);
      const cloudRides = [];
      snap.forEach((d) => cloudRides.push({ ...d.data(), id: d.id, roomCode }));

      if (cloudRides.length > 0) {
        const latestRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
        const otherRooms = latestRides.filter((ride) => (ride.roomCode || 'GENERAL') !== roomCode);
        const localOnly = latestRides.filter((ride) => (ride.roomCode || 'GENERAL') === roomCode && ride.id?.startsWith('local-'));
        const merged = [...cloudRides, ...localOnly];
        localStorage.setItem('bikerwala_scheduled_rides', JSON.stringify([...otherRooms, ...merged]));
        return merged;
      }
      return localRides;
    } catch (e) {
      console.warn('fetchScheduledRides error:', e);
      return localRides;
    }
  }

  // Toggle RSVP status for a scheduled ride
  async rsvpScheduledRide(rideId, riderName) {
    if (!rideId || !riderName) return;

    // Update local cache
    const localRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
    const ride = localRides.find((r) => r.id === rideId);
    if (ride) {
      const rsvps = new Set(ride.rsvps || []);
      if (rsvps.has(riderName)) {
        rsvps.delete(riderName);
      } else {
        rsvps.add(riderName);
      }
      ride.rsvps = Array.from(rsvps);
      localStorage.setItem('bikerwala_scheduled_rides', JSON.stringify(localRides));
    }

    if (this.isConfigured && this.db && this.roomCode && !rideId.startsWith('local-')) {
      try {
        const rideRef = doc(this.db, 'rooms', this.roomCode, 'scheduledRides', rideId);
        const rsvps = ride?.rsvps || [riderName];
        await updateDoc(rideRef, { rsvps });
      } catch (e) {
        console.warn('rsvpScheduledRide error:', e);
      }
    }
  }

  // Delete a scheduled ride
  async deleteScheduledRide(rideId) {
    if (!rideId) return;

    const localRides = JSON.parse(localStorage.getItem('bikerwala_scheduled_rides') || '[]');
    const filtered = localRides.filter((r) => r.id !== rideId);
    localStorage.setItem('bikerwala_scheduled_rides', JSON.stringify(filtered));

    if (this.isConfigured && this.db && this.roomCode && !rideId.startsWith('local-')) {
      try {
        const rideRef = doc(this.db, 'rooms', this.roomCode, 'scheduledRides', rideId);
        await deleteDoc(rideRef);
      } catch (e) {
        console.warn('deleteScheduledRide error:', e);
      }
    }
  }

  // Save a Multi-Day Trip / Tour Plan to Cloud & Local Storage
  async saveTripPlan(plan) {
    if (!plan || !plan.title) return { success: false, error: 'Invalid trip plan' };

    const planData = {
      ...plan,
      updatedAt: Date.now(),
      createdAt: plan.createdAt || Date.now(),
      roomCode: this.roomCode || 'BW-DEFAULT'
    };

    // 1. Save locally
    const localPlans = JSON.parse(localStorage.getItem('bikerwala_trip_plans') || '[]');
    const existingIdx = localPlans.findIndex((p) => p.id === plan.id);
    if (existingIdx >= 0) {
      localPlans[existingIdx] = planData;
    } else {
      localPlans.unshift(planData);
    }
    localStorage.setItem('bikerwala_trip_plans', JSON.stringify(localPlans));

    // 2. Sync to Firestore if configured
    if (this.isConfigured && this.db) {
      try {
        const collectionPath = this.roomCode 
          ? collection(this.db, 'rooms', this.roomCode, 'tripPlans')
          : collection(this.db, 'tripPlans');

        if (plan.id && !plan.id.startsWith('local-')) {
          const docRef = doc(collectionPath, plan.id);
          await setDoc(docRef, planData, { merge: true });
          return { success: true, id: plan.id, storage: 'cloud' };
        } else {
          const docRef = await addDoc(collectionPath, planData);
          planData.id = docRef.id;
          // update local copy with firestore ID
          localStorage.setItem('bikerwala_trip_plans', JSON.stringify(localPlans));
          return { success: true, id: docRef.id, storage: 'cloud' };
        }
      } catch (err) {
        console.warn('Cloud saveTripPlan error:', err);
      }
    }
    return { success: true, id: plan.id || 'local-' + Date.now(), storage: 'local' };
  }

  // Fetch all Saved Trip Plans (Cloud + Local)
  async fetchTripPlans() {
    const localPlans = JSON.parse(localStorage.getItem('bikerwala_trip_plans') || '[]');

    if (!this.isConfigured || !this.db) {
      return localPlans;
    }

    try {
      const collectionPath = this.roomCode 
        ? collection(this.db, 'rooms', this.roomCode, 'tripPlans')
        : collection(this.db, 'tripPlans');
      
      const q = query(collectionPath, orderBy('updatedAt', 'desc'), limit(25));
      const snap = await getDocs(q);
      const cloudPlans = [];
      snap.forEach((d) => cloudPlans.push({ id: d.id, ...d.data() }));

      if (cloudPlans.length > 0) {
        // Merge cloud with local, avoiding duplicates
        const map = new Map();
        localPlans.forEach(p => map.set(p.id, p));
        cloudPlans.forEach(p => map.set(p.id, p));
        const merged = Array.from(map.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        localStorage.setItem('bikerwala_trip_plans', JSON.stringify(merged));
        return merged;
      }
      return localPlans;
    } catch (e) {
      console.warn('fetchTripPlans error:', e);
      return localPlans;
    }
  }

  // Delete a Trip Plan
  async deleteTripPlan(tripId) {
    if (!tripId) throw new Error('Trip ID is required');

    const localPlans = JSON.parse(localStorage.getItem('bikerwala_trip_plans') || '[]');
    const filtered = localPlans.filter((p) => p.id !== tripId);
    localStorage.setItem('bikerwala_trip_plans', JSON.stringify(filtered));

    if (this.isConfigured && this.db && !tripId.startsWith('local-')) {
      try {
        const docRef = this.roomCode
          ? doc(this.db, 'rooms', this.roomCode, 'tripPlans', tripId)
          : doc(this.db, 'tripPlans', tripId);
        await deleteDoc(docRef);
        return { storage: 'cloud' };
      } catch (e) {
        console.warn('deleteTripPlan error:', e);
      }
      return { storage: 'local' };
    }
  }

  // Flush offline queue when network is restored
  async flushOfflineQueue() {
    if (!this.isConfigured || !this.db || this.offlineQueue.length === 0) return;

    const queue = [...this.offlineQueue];
    this.offlineQueue = [];

    for (const item of queue) {
      if (item.type === 'SIGNAL' && Date.now() - item.payload.timestamp > 20000) {
        console.warn('Expired convoy signal was not sent.');
        continue;
      }
      try {
        if (item.type === 'LOCATION') {
          const riderDocRef = doc(this.db, 'rooms', item.roomCode, 'riders', item.riderId);
          await setDoc(riderDocRef, item.payload, { merge: true });
        } else if (item.type === 'SIGNAL') {
          const signalsCol = collection(this.db, 'rooms', item.roomCode, 'signals');
          await addDoc(signalsCol, item.payload);
        }
      } catch (error) {
        console.warn('Unable to flush queued convoy update:', error);
        this.offlineQueue.push(item);
      }
    }
  }

  disconnect() {
    if (this.unsubRiders) this.unsubRiders();
    if (this.unsubSignals) this.unsubSignals();
    this.unsubRiders = null;
    this.unsubSignals = null;
    this.isConnected = false;
  }
}

export const cloudSync = new CloudSyncService();
