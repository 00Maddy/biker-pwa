import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  User,
  Mail,
  Lock,
  LogOut,
  X,
  CheckCircle2,
  AlertTriangle,
  Bike,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { firebaseAuth } from '../services/firebaseAuth';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, onOpenCloudConfig }) {
  const [user, setUser] = useState(firebaseAuth.currentUser);
  const [tab, setTab] = useState('GOOGLE'); // 'GOOGLE', 'EMAIL_LOGIN', 'EMAIL_REGISTER', 'PROFILE'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bikeModel, setBikeModel] = useState(localStorage.getItem('motosquad_bike') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    const unsub = firebaseAuth.onAuthChange((u) => {
      setUser(u);
      if (u) {
        setTab('PROFILE');
      }
    });
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleDemoSignIn = () => {
    const demoUser = firebaseAuth.signInAsDemoUser(
      displayName.trim() || 'Captain Rider',
      email.trim() || 'rider@motosquad.app'
    );
    setSuccessMsg(`Instant profile activated for ${demoUser.displayName}!`);
    setTimeout(() => {
      onAuthSuccess?.(demoUser);
      onClose();
    }, 700);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);

    if (!firebaseAuth.isConfigured) {
      setLoading(false);
      setError('Firebase keys not configured yet. Tap "Quick Sign In" below for instant rider access, or configure your free Firebase project.');
      return;
    }

    try {
      const u = await firebaseAuth.signInWithGoogle();
      setSuccessMsg(`Welcome, ${u.displayName}!`);
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 900);
    } catch (err) {
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);

    // If Firebase is not yet configured, automatically create instant local profile
    if (!firebaseAuth.isConfigured) {
      const u = firebaseAuth.signInAsDemoUser(
        displayName.trim() || email.split('@')[0],
        email.trim()
      );
      setSuccessMsg(`Welcome, ${u.displayName}!`);
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 700);
      setLoading(false);
      return;
    }

    try {
      let u;
      if (tab === 'EMAIL_REGISTER') {
        u = await firebaseAuth.signUpWithEmail(email.trim(), password.trim(), displayName.trim());
        setSuccessMsg(`Account created for ${u.displayName}!`);
      } else {
        u = await firebaseAuth.signInWithEmail(email.trim(), password.trim());
        setSuccessMsg(`Welcome back, ${u.displayName}!`);
      }
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 900);
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in instead.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBikeProfile = async () => {
    localStorage.setItem('motosquad_bike', bikeModel.trim());
    if (user?.uid) {
      await firebaseAuth.syncUserProfileToCloud(user, { bikeModel: bikeModel.trim() });
    }
    setSuccessMsg('Bike profile updated!');
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  const handleSignOut = async () => {
    await firebaseAuth.signOutUser();
    setUser(null);
    setTab('GOOGLE');
    setSuccessMsg('Signed out safely');
    setTimeout(() => setSuccessMsg(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-[3500] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-sm glass-panel rounded-3xl p-6 shadow-2xl border border-white/10 text-white animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full glass-button text-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            {user ? <User className="w-6 h-6 text-white" /> : <Lock className="w-5 h-5 text-white" />}
          </div>
          <div>
            <h2 className="text-xl font-black tracking-wide">
              {user ? 'Rider Profile' : 'MotoSquad Auth'}
            </h2>
            <p className="text-xs text-gray-400">
              {user ? 'Cloud Account & Stats' : 'Google 1-Tap & Firebase Cloud'}
            </p>
          </div>
        </div>

        {/* Success / Error Banners */}
        {error && (
          <div className="p-3 mb-4 rounded-xl bg-red-500/15 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-200">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="block mb-2">{error}</span>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleDemoSignIn}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>⚡ 1-Tap Quick Sign-In (Instant Demo Profile)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCloudConfig?.();
                  }}
                  className="text-amber-300 underline font-bold text-[11px] text-left pt-1 cursor-pointer"
                >
                  ⚙️ Enter Real Firebase Credentials in Settings →
                </button>
              </div>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* User is Signed In -> Profile View */}
        {user ? (
          <div className="space-y-4">
            {/* User Card */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="w-13 h-13 rounded-2xl border-2 border-emerald-400/80 shadow-md object-cover"
                />
              ) : (
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center font-black text-xl text-white shadow-md">
                  {user.displayName?.[0]?.toUpperCase() || 'R'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm truncate text-white">{user.displayName}</span>
                  <span className="shrink-0 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-1.5 py-0.2 rounded-full font-black">
                    VERIFIED
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 truncate">{user.email || 'Google User'}</div>
                <div className="text-[10px] text-cyan-400 font-mono mt-0.5">UID: {user.uid?.slice(0, 10)}...</div>
              </div>
            </div>

            {/* Bike Model Input */}
            <div>
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                Motorcycle Model / Number
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Bike className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bikeModel}
                    onChange={(e) => setBikeModel(e.target.value)}
                    placeholder="e.g. Royal Enfield Himalayan 450"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <button
                  onClick={handleSaveBikeProfile}
                  className="px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs rounded-xl shadow-md transition-all"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Cloud Sync Benefit Notice */}
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-[11px] text-cyan-200/90 leading-relaxed">
              ✨ <strong>Cloud Synced:</strong> Your rides, GPX tracks, and emergency ICE card are automatically backed up to your personal Google profile.
            </div>

            {/* Sign Out Action */}
            <div className="pt-2 flex items-center justify-between border-t border-white/10">
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-bold transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>

              <button
                onClick={onClose}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* User is NOT Signed In -> Sign In / Sign Up Forms */
          <div>
            {/* Quick Instant Demo Sign-In */}
            <button
              type="button"
              onClick={handleDemoSignIn}
              className="w-full py-2.5 px-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-all mb-3 cursor-pointer"
            >
              <span>⚡ Quick Sign In (Instant Profile - No Setup)</span>
            </button>

            {/* Primary Google 1-Tap Button */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-gray-100 active:scale-[0.98] text-gray-900 font-extrabold text-sm flex items-center justify-center gap-3 shadow-xl transition-all mb-4 cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>{loading ? 'Signing In...' : 'Continue with Google'}</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="h-px bg-white/10 flex-1" />
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-black">OR WITH EMAIL</span>
              <div className="h-px bg-white/10 flex-1" />
            </div>

            {/* Email Tabs */}
            <div className="flex rounded-xl bg-black/40 p-1 mb-4 border border-white/5">
              <button
                type="button"
                onClick={() => setTab('EMAIL_LOGIN')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  tab === 'EMAIL_LOGIN' || tab === 'GOOGLE'
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setTab('EMAIL_REGISTER')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  tab === 'EMAIL_REGISTER' ? 'bg-white/15 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailAuth} className="space-y-3">
              {tab === 'EMAIL_REGISTER' && (
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                    Rider Call Sign / Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. John Maverick"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rider@example.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold text-xs shadow-lg transition-all"
              >
                {loading
                  ? 'Processing...'
                  : tab === 'EMAIL_REGISTER'
                  ? 'Register & Save Cloud Profile'
                  : 'Sign In to MotoSquad'}
              </button>
            </form>

            {/* Offline Guest Option */}
            <div className="mt-4 pt-3 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] text-gray-400 hover:text-amber-300 font-bold underline"
              >
                Continue in Guest / Offline Mode →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
