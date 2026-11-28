import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { getActiveFirebaseConfig } from '../config/firebase';

class FirebaseAuthService {
  constructor() {
    this.auth = null;
    this.db = null;
    this.currentUser = null;
    this.listeners = new Set();
    this.isConfigured = false;

    // Load cached user profile if any for instant offline render
    try {
      const cached = localStorage.getItem('motosquad_auth_user');
      if (cached) {
        this.currentUser = JSON.parse(cached);
      }
    } catch (e) {}

    this.initAuth();
  }

  initAuth() {
    try {
      const config = getActiveFirebaseConfig();
      if (config && config.apiKey) {
        let app;
        if (getApps().length === 0) {
          app = initializeApp(config);
        } else {
          app = getApps()[0];
        }
        this.auth = getAuth(app);
        this.db = getFirestore(app);
        this.isConfigured = true;

        onAuthStateChanged(this.auth, async (user) => {
          if (user) {
            const userData = {
              uid: user.uid,
              displayName: user.displayName || user.email?.split('@')[0] || 'Rider',
              email: user.email,
              photoURL: user.photoURL || null,
              isAnonymous: user.isAnonymous,
              providerId: user.providerData?.[0]?.providerId || 'password'
            };
            this.currentUser = userData;
            localStorage.setItem('motosquad_auth_user', JSON.stringify(userData));

            // Sync user to Firestore
            await this.syncUserProfileToCloud(userData);
          } else {
            this.currentUser = null;
            localStorage.removeItem('motosquad_auth_user');
          }
          this.notifyListeners();
        });
      }
    } catch (err) {
      console.warn('Firebase Auth init error:', err);
    }
  }

  // Subscribe to auth state changes
  onAuthChange(callback) {
    this.listeners.add(callback);
    callback(this.currentUser);
    return () => this.listeners.delete(callback);
  }

  notifyListeners() {
    this.listeners.forEach((cb) => {
      try {
        cb(this.currentUser);
      } catch (e) {
        console.error('Auth listener error:', e);
      }
    });
  }

  // Sync rider profile to Firestore
  async syncUserProfileToCloud(userData, extraFields = {}) {
    if (!this.db || !userData?.uid) return;
    try {
      const userRef = doc(this.db, 'users', userData.uid);
      await setDoc(
        userRef,
        {
          ...userData,
          ...extraFields,
          lastSeen: serverTimestamp()
        },
        { merge: true }
      );
    } catch (e) {
      console.warn('Failed to sync user profile to cloud:', e);
    }
  }

  // Fetch full user profile from cloud
  async fetchUserProfile(uid) {
    if (!this.db || !uid) return null;
    try {
      const userRef = doc(this.db, 'users', uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return snap.data();
      }
    } catch (e) {
      console.warn('Failed to fetch user profile:', e);
    }
    return null;
  }

  // Sign In with Google
  async signInWithGoogle() {
    if (!this.auth) {
      this.initAuth();
      if (!this.auth) {
        throw new Error('Firebase configuration required. Please enter your Firebase config in Cloud settings.');
      }
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const result = await signInWithPopup(this.auth, provider);
      const user = result.user;
      const userData = {
        uid: user.uid,
        displayName: user.displayName || 'Rider',
        email: user.email,
        photoURL: user.photoURL,
        providerId: 'google.com'
      };
      this.currentUser = userData;
      localStorage.setItem('motosquad_auth_user', JSON.stringify(userData));
      localStorage.setItem('motosquad_name', userData.displayName);
      await this.syncUserProfileToCloud(userData);
      this.notifyListeners();
      return userData;
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      throw error;
    }
  }

  // Sign In with Email & Password
  async signInWithEmail(email, password) {
    if (!this.auth) {
      this.initAuth();
      if (!this.auth) throw new Error('Firebase configuration required.');
    }

    try {
      const result = await signInWithEmailAndPassword(this.auth, email, password);
      const user = result.user;
      const userData = {
        uid: user.uid,
        displayName: user.displayName || email.split('@')[0],
        email: user.email,
        photoURL: user.photoURL || null,
        providerId: 'password'
      };
      this.currentUser = userData;
      localStorage.setItem('motosquad_auth_user', JSON.stringify(userData));
      localStorage.setItem('motosquad_name', userData.displayName);
      this.notifyListeners();
      return userData;
    } catch (error) {
      console.error('Email Sign-In Error:', error);
      throw error;
    }
  }

  // Sign Up with Email, Password & Display Name
  async signUpWithEmail(email, password, displayName) {
    if (!this.auth) {
      this.initAuth();
      if (!this.auth) throw new Error('Firebase configuration required.');
    }

    try {
      const result = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = result.user;
      if (displayName) {
        await updateProfile(user, { displayName });
      }
      const userData = {
        uid: user.uid,
        displayName: displayName || email.split('@')[0],
        email: user.email,
        photoURL: null,
        providerId: 'password'
      };
      this.currentUser = userData;
      localStorage.setItem('motosquad_auth_user', JSON.stringify(userData));
      localStorage.setItem('motosquad_name', userData.displayName);
      await this.syncUserProfileToCloud(userData);
      this.notifyListeners();
      return userData;
    } catch (error) {
      console.error('Email Sign-Up Error:', error);
      throw error;
    }
  }

  // Instant Demo Rider Sign-In (Zero Firebase Config Required)
  signInAsDemoUser(displayName = 'Captain Rider', email = 'captain@motosquad.app') {
    const userData = {
      uid: 'demo-' + Math.random().toString(36).substring(2, 9),
      displayName: displayName,
      email: email,
      photoURL: null,
      providerId: 'demo'
    };
    this.currentUser = userData;
    localStorage.setItem('motosquad_auth_user', JSON.stringify(userData));
    localStorage.setItem('motosquad_name', userData.displayName);
    this.notifyListeners();
    return userData;
  }

  // Sign Out
  async signOut() {
    return this.signOutUser();
  }

  async signOutUser() {
    if (this.auth) {
      try {
        await signOut(this.auth);
      } catch (e) {
        console.warn('Sign out warning:', e);
      }
    }
    this.currentUser = null;
    localStorage.removeItem('motosquad_auth_user');
    this.notifyListeners();
  }
}

export const firebaseAuth = new FirebaseAuthService();
