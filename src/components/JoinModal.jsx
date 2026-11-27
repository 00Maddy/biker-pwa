import React, { useState } from 'react';
import { Compass, ShieldCheck, Flag, Bike } from 'lucide-react';

const COLORS = [
  { label: 'Neon Green', hex: '#00E676' },
  { label: 'Tactical Amber', hex: '#FFB800' },
  { label: 'Cyan Blue', hex: '#00D2FF' },
  { label: 'Crimson Red', hex: '#FF334B' },
  { label: 'Purple Haze', hex: '#A855F7' }
];

const ROLES = [
  { id: 'Leader', label: 'Trip Leader (Front)', desc: 'Navigates and sets pace' },
  { id: 'Mid', label: 'Mid Rider', desc: 'Rides in formation' },
  { id: 'Sweep', label: 'Sweep / Tail (Rear)', desc: 'Ensures no one is left behind' }
];

export default function JoinModal({ initialRoom, onJoin }) {
  const [name, setName] = useState(localStorage.getItem('motosquad_name') || '');
  const [role, setRole] = useState(localStorage.getItem('motosquad_role') || 'Leader');
  const [color, setColor] = useState(localStorage.getItem('motosquad_color') || COLORS[0].hex);
  const [room, setRoom] = useState(
    initialRoom || localStorage.getItem('motosquad_room') || 'RIDE-' + Math.floor(100 + Math.random() * 900)
  );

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
    <div className="fixed inset-0 z-[3000] bg-[#0B0F19] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm bg-[#161F30] border border-white/15 rounded-3xl p-6 shadow-2xl">
        {/* App Title */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-red-500 flex items-center justify-center text-white text-2xl shadow-lg">
            🏍️
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">MotoSquad</h1>
            <p className="text-xs text-gray-400">Private Companion for 3 Bikers</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Rider Name */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Your Rider Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Alex, Rahul..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#0B0F19] border border-white/20 text-white font-bold placeholder-gray-500 focus:outline-none focus:border-tactical"
            />
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Rider Role in Formation
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all text-center ${
                    role === r.id
                      ? 'bg-tactical text-black border-tactical shadow-md'
                      : 'bg-[#0B0F19] text-gray-300 border-white/10'
                  }`}
                >
                  {r.id}
                </button>
              ))}
            </div>
          </div>

          {/* Bike Color Tag */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Bike Icon Color
            </label>
            <div className="flex items-center justify-between px-2 py-1">
              {COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className={`w-9 h-9 rounded-full transition-all flex items-center justify-center ${
                    color === c.hex ? 'ring-4 ring-white/50 scale-110' : 'opacity-70'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Room / Squad Code */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Trip Room Code (Share with friends)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. LADAKH-24"
              value={room}
              onChange={(e) => setRoom(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 rounded-2xl bg-[#0B0F19] border border-white/20 text-tactical font-mono font-extrabold tracking-wider focus:outline-none focus:border-tactical"
            />
          </div>

          {/* Start Ride Button */}
          <button
            type="submit"
            className="w-full py-4 mt-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-base uppercase tracking-wider shadow-xl shadow-amber-500/30 btn-tactical"
          >
            JOIN SQUAD RADAR
          </button>
        </form>
      </div>
    </div>
  );
}
