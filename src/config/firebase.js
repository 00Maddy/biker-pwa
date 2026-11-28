// Default Firebase Configuration for MotoSquad
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCwRMIZMVIi5qlRAu8QGyDFv_IolDE7dxw",
  authDomain: "biker-pwa.firebaseapp.com",
  projectId: "biker-pwa",
  storageBucket: "biker-pwa.firebasestorage.app",
  messagingSenderId: "48509742236",
  appId: "1:48509742236:web:804595d0ebe9c1a7031159",
  measurementId: "G-ELSFLDS89B"
};

export function getActiveFirebaseConfig() {
  try {
    const saved = localStorage.getItem('motosquad_firebase_config');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Firebase config read error:', e);
  }
  return DEFAULT_FIREBASE_CONFIG;
}
