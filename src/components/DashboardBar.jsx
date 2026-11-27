import React from 'react';
import { Shield, Battery, Users, Sun, HeartPulse, BarChart3, Mic, Sparkles } from 'lucide-react';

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
  isGloveModeOpen,
  onToggleGloveMode,
  isVoiceCommandsActive,
  onToggleVoiceCommands,
  lastVoiceHeard,
  isSimulating,
  onToggleSimulation,
  networkStatus
}) {
  return (
    <div className="bg-[#121826] border-b border-white/10 px-3 py-2 flex items-center justify-between text-white z-[600] shadow-md select-none">
      {/* Left: Speedometer Heads-Up & Battery */}
      <div className="flex items-center gap-2">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white leading-none">
            {mySpeed != null ? mySpeed : 0}
          </span>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">KM/H</span>
        </div>

        {myBattery != null && (
          <div className="hidden xs:flex items-center gap-1 text-[11px] font-mono text-gray-400 pl-1 border-l border-white/10">
            <Battery className={`w-3.5 h-3.5 ${myBattery < 20 ? 'text-dangerred' : 'text-safegreen'}`} />
            <span>{myBattery}%</span>
          </div>
        )}
      </div>

      {/* Center: Room Code Pill & Squad Count */}
      <div
        onClick={onOpenRoster}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1E293B] active:bg-[#334155] rounded-full border border-white/15 cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse" />
        <span className="font-mono text-xs font-bold tracking-wider text-tactical">{roomCode}</span>
        <div className="flex items-center gap-1 text-xs text-gray-300 font-semibold pl-1 border-l border-white/20">
          <Users className="w-3.5 h-3.5 text-neonblue" />
          <span>{riderCount}/3</span>
        </div>
      </div>

      {/* Right: Glove Mode, Voice, Stats, ICE, WakeLock, Test */}
      <div className="flex items-center gap-1.5">
        {/* Glove Mode Swipe HUD Toggle */}
        <button
          onClick={onToggleGloveMode}
          className={`p-1.5 sm:p-2 rounded-xl border transition-all text-xs font-bold flex items-center gap-1 btn-tactical ${
            isGloveModeOpen
              ? 'bg-tactical text-black border-tactical shadow-lg shadow-amber-500/30'
              : 'bg-white/5 text-gray-300 border-white/10'
          }`}
          title="Toggle Glove Swipe Mode (Easy Knuckle Swipes)"
        >
          <span>🧤</span>
        </button>

        {/* Voice Command Hands-Free Toggle */}
        <button
          onClick={onToggleVoiceCommands}
          className={`p-1.5 sm:p-2 rounded-xl border transition-all btn-tactical ${
            isVoiceCommandsActive
              ? 'bg-[#00E676]/20 text-[#00E676] border-[#00E676]/60 shadow-md ring-2 ring-[#00E676]/30'
              : 'bg-white/5 text-gray-400 border-white/10'
          }`}
          title={isVoiceCommandsActive ? 'Voice Commands: ON (Listening into Helmet Mic)' : 'Enable Hands-Free Voice Commands'}
        >
          <span className="text-xs">🗣️</span>
        </button>

        {/* Ride Stats & GPX */}
        <button
          onClick={onOpenTripStats}
          className="p-1.5 sm:p-2 rounded-xl bg-white/5 active:bg-white/15 border border-white/10 text-white"
          title="Trip Stats & GPX Route"
        >
          <BarChart3 className="w-4 h-4 text-neonblue" />
        </button>

        {/* ICE Medical Emergency Card */}
        <button
          onClick={onOpenIce}
          className="p-1.5 sm:p-2 rounded-xl bg-red-500/10 active:bg-red-500/20 border border-red-500/30 text-dangerred"
          title="ICE Emergency Profile"
        >
          <HeartPulse className="w-4 h-4" />
        </button>

        {/* Screen Wake Lock */}
        <button
          onClick={onToggleWakeLock}
          className={`p-1.5 sm:p-2 rounded-xl border transition-all btn-tactical ${
            wakeLockActive
              ? 'bg-[#00E676]/20 text-[#00E676] border-[#00E676]/50'
              : 'bg-white/5 text-gray-400 border-white/10'
          }`}
          title={wakeLockActive ? 'Handlebar Screen Awake: ON' : 'Keep Screen Awake'}
        >
          <Sun className="w-4 h-4" />
        </button>

        {/* Desk Demo Simulator */}
        <button
          onClick={onToggleSimulation}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
            isSimulating
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
              : 'bg-white/5 text-gray-400 border-white/10'
          }`}
          title="Toggle 2 Simulated Friends for Desk Testing"
        >
          {isSimulating ? 'SIM' : 'TEST'}
        </button>
      </div>
    </div>
  );
}
