import React from 'react';
import { Shield, Battery, Users, Sun, HeartPulse, BarChart3, Mic, Sparkles, Navigation, Cloud, User } from 'lucide-react';

export default function DashboardBar({
  mySpeed,
  roomCode,
  riderCount,
  myBattery,
  wakeLockActive,
  onToggleWakeLock,
  onOpenRoster,
  onOpenIce,
  onOpenTripStats,
  onOpenCloud,
  user,
  onOpenAuth,
  isGloveModeOpen,
  onToggleGloveMode,
  isVoiceCommandsActive,
  onToggleVoiceCommands,
  isSimulating,
  onToggleSimulation,
  networkStatus
}) {
  return (
    <div className="glass-panel border-b border-white/10 px-3.5 py-2.5 flex items-center justify-between text-white z-[600] shadow-2xl select-none">
      {/* Left: Modern Digital Odometer HUD */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-baseline gap-1 bg-black/40 px-3 py-1.5 rounded-2xl border border-white/10 shadow-inner">
          <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white leading-none drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]">
            {mySpeed != null ? mySpeed : 0}
          </span>
          <span className="text-[10px] font-extrabold text-amber-400 tracking-wider">KM/H</span>
        </div>

        {myBattery != null && (
          <div className="hidden xs:flex items-center gap-1.5 px-2 py-1 rounded-xl bg-white/5 border border-white/5 text-[11px] font-mono font-bold text-gray-300">
            <Battery className={`w-3.5 h-3.5 ${myBattery < 20 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`} />
            <span>{myBattery}%</span>
          </div>
        )}
      </div>

      {/* Center: Glowing Squad Status Island */}
      <div
        onClick={onOpenRoster}
        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border cursor-pointer transition-all duration-300 glass-pill ${
          riderCount >= 3
            ? 'border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
            : riderCount === 2
            ? 'border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
            : 'border-white/15'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <span
            className={`w-2 h-2 rounded-full ${
              riderCount >= 3
                ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]'
                : riderCount === 2
                ? 'bg-amber-400 shadow-[0_0_8px_#F59E0B] animate-pulse'
                : 'bg-cyan-400 animate-ping'
            }`}
          />
        </div>

        <span className="font-mono text-xs font-black tracking-wider text-amber-400 drop-shadow-sm">
          {roomCode}
        </span>

        <div className="flex items-center gap-1 text-xs text-gray-200 font-extrabold pl-1.5 border-l border-white/15">
          <Users className="w-3.5 h-3.5 text-cyan-400" />
          <span>{riderCount}/3</span>
        </div>
      </div>

      {/* Right: Modern Instrument Controls */}
      <div className="flex items-center gap-1.5">
        {/* Glove Mode Tactile Button */}
        <button
          onClick={onToggleGloveMode}
          className={`p-2 rounded-2xl border transition-all text-sm font-bold flex items-center justify-center glass-button ${
            isGloveModeOpen
              ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.5)] scale-105'
              : 'text-gray-300 hover:text-white'
          }`}
          title="Toggle Glove Swipe Mode"
        >
          <span>🧤</span>
        </button>

        {/* Voice Command Hands-Free Toggle */}
        <button
          onClick={onToggleVoiceCommands}
          className={`p-2 rounded-2xl border transition-all text-sm flex items-center justify-center glass-button ${
            isVoiceCommandsActive
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
              : 'text-gray-400 hover:text-white'
          }`}
          title={isVoiceCommandsActive ? 'Voice Commands Active' : 'Enable Voice Commands'}
        >
          <span>🗣️</span>
        </button>

        {/* Trip Stats & GPX */}
        <button
          onClick={onOpenTripStats}
          className="p-2 rounded-2xl glass-button text-cyan-400 hover:text-cyan-300"
          title="Trip Stats & GPX Route"
        >
          <BarChart3 className="w-4 h-4" />
        </button>

        {/* Centralized Cloud & Archive */}
        <button
          onClick={onOpenCloud}
          className="p-2 rounded-2xl glass-button text-blue-400 hover:text-blue-300"
          title="Centralized Cloud & Multi-Day Archive"
        >
          <Cloud className="w-4 h-4" />
        </button>

        {/* User Account & Cloud Profile */}
        <button
          onClick={onOpenAuth}
          className={`p-1.5 rounded-2xl border transition-all ${
            user
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.25)]'
              : 'glass-button text-gray-300 hover:text-white'
          }`}
          title={user ? `Signed In as ${user.displayName}` : 'Sign In with Google / Account'}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="w-5 h-5 rounded-full object-cover" />
          ) : (
            <User className="w-4 h-4" />
          )}
        </button>

        {/* ICE Emergency Profile */}
        <button
          onClick={onOpenIce}
          className="p-2 rounded-2xl bg-red-500/15 active:bg-red-500/30 border border-red-500/30 text-red-400 hover:text-red-300"
          title="ICE Emergency Card"
        >
          <HeartPulse className="w-4 h-4" />
        </button>

        {/* Handlebar Screen Wake Lock */}
        <button
          onClick={onToggleWakeLock}
          className={`p-2 rounded-2xl border transition-all glass-button ${
            wakeLockActive
              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
              : 'text-gray-400'
          }`}
          title={wakeLockActive ? 'Screen Awake: ON' : 'Keep Screen Awake'}
        >
          <Sun className="w-4 h-4" />
        </button>

        {/* Simulation Desk Test */}
        <button
          onClick={onToggleSimulation}
          className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black tracking-wider uppercase border transition-all ${
            isSimulating
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black border-transparent shadow-[0_0_15px_rgba(245,158,11,0.4)]'
              : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
          }`}
          title="Simulate 2 Virtual Riders for Testing"
        >
          {isSimulating ? 'SIM: ON' : 'TEST'}
        </button>
      </div>
    </div>
  );
}
