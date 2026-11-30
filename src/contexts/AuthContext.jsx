import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { firebaseAuth } from '../services/firebaseAuth';

const AuthContext = createContext(null);

function readSavedSession() {
  try {
    const saved = localStorage.getItem('bikerwala_user_session');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function createSession(user) {
  return {
    uid: user.uid,
    displayName: user.displayName || 'Rider',
    email: user.email || '',
    photoURL: user.photoURL || null,
    isGuest: Boolean(user.isGuest),
    loginTime: user.loginTime || Date.now()
  };
}

export function AuthProvider({ children }) {
  const [userSession, setUserSession] = useState(readSavedSession);
  const [isAuthLoading, setIsAuthLoading] = useState(firebaseAuth.isConfigured);

  useEffect(() => {
    if (!firebaseAuth.isConfigured) {
      setUserSession((current) => current?.isGuest ? current : null);
      setIsAuthLoading(false);
      return undefined;
    }

    return firebaseAuth.onAuthChange((user) => {
      setUserSession((current) => user ? createSession(user) : current?.isGuest ? current : null);
      setIsAuthLoading(false);
    });
  }, []);

  useEffect(() => {
    if (userSession) {
      localStorage.setItem('bikerwala_user_session', JSON.stringify(userSession));
    } else {
      localStorage.removeItem('bikerwala_user_session');
    }
  }, [userSession]);

  const value = useMemo(() => ({
    userSession,
    isAuthLoading,
    async signInWithGoogle() {
      const user = await firebaseAuth.signInWithGoogle();
      const session = createSession(user);
      setUserSession(session);
      return user;
    },
    async signInWithEmail(email, password) {
      const user = await firebaseAuth.signInWithEmail(email, password);
      const session = createSession(user);
      setUserSession(session);
      return user;
    },
    async signUpWithEmail(email, password, displayName) {
      const user = await firebaseAuth.signUpWithEmail(email, password, displayName);
      const session = createSession(user);
      setUserSession(session);
      return user;
    },
    continueAsGuest(displayName, email = '') {
      const user = {
        uid: `rider-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        displayName: displayName || 'Rider',
        email,
        isGuest: true,
        loginTime: Date.now()
      };
      setUserSession(createSession(user));
      return user;
    },
    async signOut() {
      await firebaseAuth.signOutUser();
      setUserSession(null);
    }
  }), [userSession, isAuthLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
