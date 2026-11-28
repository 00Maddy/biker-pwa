import React, { useState, useEffect } from 'react';
import { Compass, Users, User, LogIn, Check } from 'lucide-react';
import { firebaseAuth } from '../services/firebaseAuth';

const COLORS = [
  { label: 'Emerald', hex: '#10B981' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Cyan', hex: '#06B6D4' },
  { label: 'Red', hex: '#EF4444' },
  { label: 'Purple', hex: '#A855F7' }
];

const ROLES = [
  { id: 'Leader', label: 'Leader', desc: 'Front Navigator' },
  { id: 'Rider', label: 'Rider', desc: 'Squad Member' },
  { id: 'Sweep', label: 'Sweep', desc: 'Rear Guard' },
  { id: 'Marshal', label: 'Marshal', desc: 'Safety & Medic' }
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
    const finalName = name.trim() || `Rider-${Math.floor(Math.random() * 900 + 100)}`;
    const finalRoom = (room.trim() || 'TRIP-77').toUpperCase();

    localStorage.setItem('motosquad_name', finalName);
    localStorage.setItem('motosquad_role', role);
    localStorage.setItem('motosquad_color', color);
    localStorage.setItem('motosquad_room', finalRoom);

    onJoin({
      name: finalName,
      role,
      color,
      roomCode: finalRoom
    });
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-[#070B14] flex flex-col justify-center items-center p-4 overflow-y-auto select-none">
      <div className="relative w-full max-w-sm glass-panel rounded-3xl p-5 sm:p-6 shadow-2xl border border-white/10 my-auto">
        {/* Header Branding */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-xl shadow-lg shrink-0">
            🏍️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white tracking-tight">MotoSquad</h1>
              <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-normal">Real-Time Motorcycle Squad Radar</p>
          </div>
        </div>

        {/* Quick Auth Status Bar */}
        <div className="p-3 mb-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-2.5 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="w-7 h-7 rounded-full border border-emerald-400/80 object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-slate-400">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {user ? user.displayName : 'Guest Profile'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {user ? (user.email || 'Cloud Synced') : 'Tap to sign in with Google'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAuth}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] text-slate-200 font-semibold border border-white/10 transition-all cursor-pointer shrink-0"
          >
            {user ? 'Account' : 'Sign In'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Rider Name */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Rider Call-Sign / Name
            </label>
            <input
              type="text"
              placeholder="e.g. Maverick, Alex..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white font-medium text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-all"
            />
          </div>

          {/* Formation Position Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Role in Formation
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all ${
                    role === r.id
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                      : 'bg-white/[0.03] text-slate-300 border-white/[0.06] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="text-[11px] font-semibold block">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Bike Marker Color */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Radar Pin Color
            </label>
            <div className="flex items-center justify-between px-2 py-1.5 bg-white/[0.03] rounded-xl border border-white/[0.06]">
              {COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                    color === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {color === c.hex && <Check className="w-3.5 h-3.5 text-black font-bold" />}
                </button>
              ))}
            </div>
          </div>

          {/* Room / Squad Code */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Squad Room Code (Match with group)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. TRIP-77"
              value={room}
              onChange={(e) => setRoom(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-amber-400 font-mono font-bold text-sm tracking-wider focus:outline-none focus:border-amber-400/50 transition-all"
            />
          </div>

          {/* Start Ride Button */}
          <button
            type="submit"
            className="w-full py-3 mt-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg transition-all btn-tactical cursor-pointer"
          >
            Start Squad Radar
          </button>
        </form>
      </div>
    </div>
  );
}
