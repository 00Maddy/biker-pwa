import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Lock,
  LogOut,
  X,
  CheckCircle2,
  AlertTriangle,
  Bike,
  ExternalLink,
  Zap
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
    setSuccessMsg(`Profile ready for ${demoUser.displayName}!`);
    setTimeout(() => {
      onAuthSuccess?.(demoUser);
      onClose();
    }, 600);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);

    if (!firebaseAuth.isConfigured) {
      setLoading(false);
      setError('Firebase keys are not configured yet. Use Instant Sign-In or configure Firebase in Settings.');
      return;
    }

    try {
      const u = await firebaseAuth.signInWithGoogle();
      setSuccessMsg(`Welcome, ${u.displayName}!`);
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 700);
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('unauthorized-domain')) {
        setError('Domain not authorized in Firebase. Add "biker-pwa.vercel.app" to Firebase Console > Authentication > Settings > Authorized domains.');
      } else {
        setError(msg || 'Failed to sign in with Google');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);

    if (!firebaseAuth.isConfigured) {
      const u = firebaseAuth.signInAsDemoUser(
        displayName.trim() || email.split('@')[0],
        email.trim()
      );
      setSuccessMsg(`Welcome, ${u.displayName}!`);
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 600);
      setLoading(false);
      return;
    }

    try {
      let u;
      if (tab === 'EMAIL_REGISTER') {
        u = await firebaseAuth.signUpWithEmail(email.trim(), password.trim(), displayName.trim());
        setSuccessMsg('Account created successfully!');
      } else {
        u = await firebaseAuth.signInWithEmail(email.trim(), password.trim());
        setSuccessMsg(`Welcome back, ${u.displayName || u.email}!`);
      }
      setTimeout(() => {
        onAuthSuccess?.(u);
        onClose();
      }, 700);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBikeProfile = () => {
    localStorage.setItem('motosquad_bike', bikeModel.trim());
    setSuccessMsg('Motorcycle profile updated!');
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  const handleSignOut = async () => {
    await firebaseAuth.signOut();
    setUser(null);
    setTab('GOOGLE');
    setSuccessMsg('Signed out successfully.');
    setTimeout(() => setSuccessMsg(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#0B111E]/95 border border-white/10 rounded-3xl p-5 sm:p-6 w-full max-w-sm shadow-2xl relative select-none">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
            {user ? <User className="w-5 h-5 text-emerald-400" /> : <Lock className="w-5 h-5 text-sky-400" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              {user ? 'Rider Profile' : 'Rider Account'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {user ? 'Sync and ride statistics' : 'Sign in to sync routes and stats'}
            </p>
          </div>
        </div>

        {/* Error Notice */}
        {error && (
          <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed text-[11px]">
              {error}
            </div>
          </div>
        )}

        {/* Success Notice */}
        {successMsg && (
          <div className="p-2.5 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-medium">{successMsg}</span>
          </div>
        )}

        {/* User is Signed In -> Profile View */}
        {user ? (
          <div className="space-y-3.5">
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="w-11 h-11 rounded-xl border border-white/10 object-cover"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center font-bold text-base text-white">
                  {user.displayName?.[0]?.toUpperCase() || 'R'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs truncate text-white">{user.displayName}</span>
                  <span className="shrink-0 text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full font-bold">
                    VERIFIED
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{user.email || 'Google User'}</div>
              </div>
            </div>

            {/* Bike Model Input */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Motorcycle Model / Number
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Bike className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bikeModel}
                    onChange={(e) => setBikeModel(e.target.value)}
                    placeholder="e.g. Himalayan 450 / Duke 390"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <button
                  onClick={handleSaveBikeProfile}
                  className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all btn-tactical"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Sign Out Action */}
            <div className="pt-2 flex items-center justify-between border-t border-white/[0.08]">
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>

              <button
                onClick={onClose}
                className="px-3.5 py-1.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-xs rounded-xl transition-all"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* User is NOT Signed In -> Sign In Forms */
          <div className="space-y-3">
            {/* Primary Google 1-Tap Button */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-bold text-xs flex items-center justify-center gap-2.5 shadow-md transition-all cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
              <span>{loading ? 'Connecting...' : 'Continue with Google'}</span>
            </button>

            {/* Instant Demo Sign-In */}
            <button
              type="button"
              onClick={handleDemoSignIn}
              className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Instant Rider Sign-In (No Setup)</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-2.5 my-2">
              <div className="h-px bg-white/[0.08] flex-1" />
              <span className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">Or with email</span>
              <div className="h-px bg-white/[0.08] flex-1" />
            </div>

            {/* Email Tabs */}
            <div className="flex rounded-xl bg-white/[0.04] p-1 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setTab('EMAIL_LOGIN')}
                className={`flex-1 py-1 text-[11px] font-semibold rounded-lg transition-all ${
                  tab === 'EMAIL_LOGIN' || tab === 'GOOGLE'
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setTab('EMAIL_REGISTER')}
                className={`flex-1 py-1 text-[11px] font-semibold rounded-lg transition-all ${
                  tab === 'EMAIL_REGISTER' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Register
              </button>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailAuth} className="space-y-2.5">
              {tab === 'EMAIL_REGISTER' && (
                <div>
                  <label className="text-[10px] font-medium text-slate-400 block mb-1">
                    Rider Name / Call Sign
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Maverick"
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] font-medium text-slate-400 block mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rider@example.com"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-medium text-slate-400 block mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-all btn-tactical"
              >
                {loading
                  ? 'Processing...'
                  : tab === 'EMAIL_REGISTER'
                  ? 'Register Profile'
                  : 'Sign In'}
              </button>
            </form>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-[10px] text-slate-400 hover:text-white transition-colors"
              >
                Continue in Guest Mode
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
