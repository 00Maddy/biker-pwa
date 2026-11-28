import React, { useState, useEffect } from 'react';
import { Compass, ShieldCheck, Flag, Bike, Info, Sparkles, User, LogIn } from 'lucide-react';
import { firebaseAuth } from '../services/firebaseAuth';

const COLORS = [
  { label: 'Neon Green', hex: '#10B981' },
  { label: 'Solar Amber', hex: '#F59E0B' },
  { label: 'Hyper Cyan', hex: '#06B6D4' },
  { label: 'Racing Red', hex: '#EF4444' },
  { label: 'Purple Haze', hex: '#A855F7' }
];

const ROLES = [
  { id: 'Leader', label: 'Leader', icon: '👑', desc: 'Front Navigator' },
  { id: 'Rider', label: 'Rider', icon: '⚡', desc: 'Squad Member' },
  { id: 'Sweep', label: 'Sweep', icon: '🛡️', desc: 'Tail / Rear Guard' },
  { id: 'Marshal', label: 'Marshal', icon: '🚑', desc: 'Safety & Medic' },
  { id: 'Scout', label: 'Scout', icon: '🔭', desc: 'Advance Route' },
  { id: 'Photo', label: 'Photo', icon: '📸', desc: 'Trip Media' }
];

export default function JoinModal({ initialRoom, initialRole, onJoin, onOpenAuth }) {
  const [user, setUser] = useState(firebaseAuth.currentUser);
  const [name, setName] = useState(
    firebaseAuth.currentUser?.displayName || localStorage.getItem('motosquad_name') || ''
  );
  const [role, setRole] = useState(
    initialRole || localStorage.getItem('motosquad_role') || 'Rider'
  );
  const [color, setColor] = useState(localStorage.getItem('motosquad_color') || COLORS[0].hex);
  const [room, setRoom] = useState(
    initialRoom || localStorage.getItem('motosquad_room') || 'TRIP-77'
  );

  useEffect(() => {
    const unsub = firebaseAuth.onAuthChange((u) => {
      setUser(u);
      if (u?.displayName) {
        setName(u.displayName);
      }
    });
    return () => unsub();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !room.trim()) return;

    localStorage.setItem('motosquad_name', name.trim());
    localStorage.setItem('motosquad_role', role);
    localStorage.setItem('motosquad_color', color);
    localStorage.setItem('motosquad_room', room.trim().toUpperCase());

    onJoin({
      name: name.trim(),
      role,
      color,
      roomCode: room.trim().toUpperCase()
    });
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-[#060911] flex flex-col justify-center items-center p-4 overflow-y-auto">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative w-full max-w-sm glass-panel rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/10 my-auto">
        {/* Header Branding */}
        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-600 flex items-center justify-center text-white text-2xl shadow-xl neon-glow-amber">
            🏍️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white tracking-wide">MotoSquad</h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                PRO
              </span>
            </div>
            <p className="text-xs text-gray-400 font-medium">Motorcycle Companion for Riding Squads & Clubs</p>
          </div>
        </div>

        {/* Squad Connection Guide Pill */}
        <div className="p-3 mb-4 rounded-2xl bg-slate-900/80 border border-sky-500/30 flex items-start gap-2.5 text-xs text-sky-200 shadow-md">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed">
            <strong>Group Squad Connect:</strong> All riders in your group enter the <strong>exact same Room Code</strong>. No rider limit!
          </div>
        </div>

        {/* Google 1-Tap / Firebase Auth Card */}
        <div className="p-3 mb-5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3 shadow-inner">
          {user ? (
            <div className="flex items-center gap-2.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full border border-emerald-400 object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-bold text-xs">
                  {user.displayName?.[0] || 'R'}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate flex items-center gap-1">
                  <span>{user.displayName}</span>
                  <span className="text-[9px] text-emerald-400">✓</span>
                </div>
                <div className="text-[10px] text-gray-400 truncate">{user.email || 'Cloud Rider'}</div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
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
              <div className="text-[11px] text-gray-300 font-bold">
                Sign In with Google
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAuth}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-[11px] text-amber-300 font-extrabold border border-white/10 shrink-0 transition-all cursor-pointer"
          >
            {user ? 'Profile' : '1-Tap Auth'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Rider Name */}
          <div>
            <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
              Rider Call-Sign / Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul, Alex, Vikram..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/15 text-white font-extrabold text-sm placeholder-gray-500 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 transition-all shadow-inner"
            />
          </div>

          {/* Formation Position Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-wider">
                Position in Formation
              </label>
              <span className="text-[10px] text-emerald-400 font-bold">Pick your role</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`py-2.5 px-1 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-0.5 ${
                    role === r.id
                      ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-black border-amber-300 shadow-lg neon-glow-amber font-black scale-[1.03]'
                      : 'bg-black/30 text-gray-300 border-white/10 hover:border-white/20'
                  }`}
                >
                  <span className="text-base">{r.icon}</span>
                  <span className="text-[11px] font-black">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Bike Marker Color */}
          <div>
            <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
              Bike Icon Color
            </label>
            <div className="flex items-center justify-between px-2 py-1 bg-black/30 rounded-2xl border border-white/10">
              {COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className={`w-8 h-8 rounded-full transition-all flex items-center justify-center ${
                    color === c.hex ? 'ring-4 ring-white shadow-lg scale-110' : 'opacity-60 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Room / Squad Code */}
          <div>
            <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
              Trip Room Code (Must match on all phones)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. TRIP-77"
              value={room}
              onChange={(e) => setRoom(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/15 text-amber-400 font-mono font-black text-base tracking-wider focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 transition-all shadow-inner"
            />
          </div>

          {/* Start Ride Button */}
          <button
            type="submit"
            className="w-full py-4 mt-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 active:from-amber-500 active:to-orange-600 text-black font-black text-base uppercase tracking-wider shadow-2xl neon-glow-amber btn-tactical transition-all"
          >
            START SQUAD RADAR
          </button>
        </form>
      </div>
    </div>
  );
}
