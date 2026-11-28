import React, { useState, useRef, useEffect } from 'react';
import { 
  Battery, Users, Sun, HeartPulse, BarChart3, Cloud, 
  User, MoreVertical, X, Activity, Compass, Shield, QrCode, ShieldAlert
} from 'lucide-react';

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
  onOpenInvite,
  onTestCrash,
  networkStatus
}) {
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsToolsMenuOpen(false);
      }
    }
    if (isToolsMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isToolsMenuOpen]);

  return (
    <div className="relative z-[600]">
      <div className="glass-panel border-b border-white/[0.08] px-3 sm:px-4 py-2 flex items-center justify-between text-white shadow-xl select-none">
        {/* Left: Clean Precision Speedometer */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex items-baseline gap-1 bg-white/[0.04] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-white/[0.08] shadow-inner">
            <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white leading-none">
              {mySpeed != null ? mySpeed : 0}
            </span>
            <span className="text-[9px] font-bold text-slate-400 tracking-wider">KM/H</span>
          </div>

          {myBattery != null && (
            <div className="hidden xs:flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[10px] sm:text-[11px] font-mono font-medium text-slate-400">
              <Battery className={`w-3.5 h-3.5 ${myBattery < 20 ? 'text-red-400' : 'text-emerald-400'}`} />
              <span>{myBattery}%</span>
            </div>
          )}
        </div>

        {/* Center: Modern Squad Island Pill */}
        <div
          onClick={onOpenRoster}
          className={`flex items-center gap-2 px-3 py-1 sm:py-1.5 rounded-full border cursor-pointer transition-all duration-200 shrink-0 ${
            riderCount >= 2
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-white/[0.03] border-white/[0.08] hover:border-white/20 text-slate-300'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              riderCount >= 2 ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]' : 'bg-cyan-400 animate-pulse'
            }`}
          />

          <span className="font-mono text-[11px] sm:text-xs font-bold tracking-wider text-slate-200">
            {roomCode}
          </span>

          <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-400 font-medium pl-1.5 border-l border-white/10">
            <Users className="w-3 h-3 text-slate-400" />
            <span>{riderCount}</span>
            <span className="hidden sm:inline">{riderCount === 1 ? 'Rider' : 'Riders'}</span>
          </div>
        </div>

        {/* Right: Modern Instrument Controls */}
        <div className="flex items-center gap-1.5">
          {/* ICE Emergency Profile Button */}
          <button
            onClick={onOpenIce}
            className="p-1.5 sm:p-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 active:bg-red-500/35 border border-red-500/30 text-red-400 transition-all flex items-center justify-center btn-tactical"
            title="ICE Emergency Profile"
          >
            <HeartPulse className="w-4 h-4 text-red-400" />
          </button>

          {/* Desktop Inline Controls */}
          <div className="hidden lg:flex items-center gap-1.5">
            {/* Glove Mode */}
            <button
              onClick={onToggleGloveMode}
              className={`p-2 rounded-xl border transition-all text-xs font-bold flex items-center justify-center ${
                isGloveModeOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
              }`}
              title="Tactile Glove Mode"
            >
              <span>🧤</span>
            </button>

            {/* Voice Command */}
            <button
              onClick={onToggleVoiceCommands}
              className={`p-2 rounded-xl border transition-all text-xs flex items-center justify-center ${
                isVoiceCommandsActive
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
              }`}
              title={isVoiceCommandsActive ? 'Voice Commands: Active' : 'Enable Voice Commands'}
            >
              <span>🗣️</span>
            </button>

            {/* Trip Stats */}
            <button
              onClick={onOpenTripStats}
              className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all"
              title="Trip Stats & Elevation"
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            {/* Centralized Cloud */}
            <button
              onClick={onOpenCloud}
              className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all"
              title="Cloud Sync & Multi-Day Archive"
            >
              <Cloud className="w-4 h-4" />
            </button>

            {/* Screen Wake Lock */}
            <button
              onClick={onToggleWakeLock}
              className={`p-2 rounded-xl border transition-all ${
                wakeLockActive
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
              }`}
              title={wakeLockActive ? 'Screen Awake: ON' : 'Keep Screen Awake'}
            >
              <Sun className="w-4 h-4" />
            </button>

            {/* Simulation Desk Test */}
            <button
              onClick={onToggleSimulation}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold tracking-wider uppercase border transition-all ${
                isSimulating
                  ? 'bg-white/20 text-white border-white/30'
                  : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-white'
              }`}
              title="Simulate 2 Virtual Riders"
            >
              {isSimulating ? 'SIM: ON' : 'SIM'}
            </button>
          </div>

          {/* User Account */}
          <button
            onClick={onOpenAuth}
            className={`p-1.5 sm:p-2 rounded-xl border transition-all ${
              user
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
            title={user ? `Signed in as ${user.displayName}` : 'Sign In'}
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-4 h-4 rounded-full object-cover" />
            ) : (
              <User className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Tools Menu Button */}
          <button
            onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
            className={`lg:hidden p-1.5 sm:p-2 rounded-xl border transition-all relative ${
              isToolsMenuOpen || isGloveModeOpen || isVoiceCommandsActive || wakeLockActive
                ? 'bg-white/15 border-white/25 text-white'
                : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
            title="Cockpit Controls"
          >
            {isToolsMenuOpen ? <X className="w-4 h-4" /> : <MoreVertical className="w-4 h-4" />}
            {(isGloveModeOpen || isVoiceCommandsActive || wakeLockActive || isSimulating) && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* Floating Tools Popover */}
      {isToolsMenuOpen && (
        <div
          ref={menuRef}
          className="lg:hidden absolute right-3 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-[#0D1526]/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-3 shadow-2xl z-[700] flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.08] text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Cockpit Tools</span>
            <button onClick={() => setIsToolsMenuOpen(false)} className="text-slate-400 hover:text-white p-0.5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {/* Glove Mode */}
            <button
              onClick={() => { onToggleGloveMode(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-xl border flex items-center gap-2 text-left text-xs font-semibold transition-all ${
                isGloveModeOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <span className="text-base">🧤</span>
              <div>
                <p className="leading-tight text-[11px]">Glove Mode</p>
                <p className="text-[9px] font-normal text-slate-400">{isGloveModeOpen ? 'Active' : 'Off'}</p>
              </div>
            </button>

            {/* Voice Commands */}
            <button
              onClick={() => { onToggleVoiceCommands(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-xl border flex items-center gap-2 text-left text-xs font-semibold transition-all ${
                isVoiceCommandsActive
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <span className="text-base">🗣️</span>
              <div>
                <p className="leading-tight text-[11px]">Voice Cmds</p>
                <p className="text-[9px] font-normal text-slate-400">{isVoiceCommandsActive ? 'Listening' : 'Off'}</p>
              </div>
            </button>

            {/* Trip Stats */}
            <button
              onClick={() => { onOpenTripStats(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-xl border bg-white/[0.03] border-white/[0.08] text-slate-200 hover:bg-white/[0.06] flex items-center gap-2 text-left text-xs font-semibold transition-all"
            >
              <BarChart3 className="w-4 h-4 shrink-0 text-sky-400" />
              <div>
                <p className="leading-tight text-[11px]">Trip Stats</p>
                <p className="text-[9px] font-normal text-slate-400">GPX & Speed</p>
              </div>
            </button>

            {/* Cloud Archive */}
            <button
              onClick={() => { onOpenCloud(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-xl border bg-white/[0.03] border-white/[0.08] text-slate-200 hover:bg-white/[0.06] flex items-center gap-2 text-left text-xs font-semibold transition-all"
            >
              <Cloud className="w-4 h-4 shrink-0 text-indigo-400" />
              <div>
                <p className="leading-tight text-[11px]">Cloud Sync</p>
                <p className="text-[9px] font-normal text-slate-400">History logs</p>
              </div>
            </button>

            {/* Screen Awake */}
            <button
              onClick={() => { onToggleWakeLock(); }}
              className={`p-2.5 rounded-xl border flex items-center gap-2 text-left text-xs font-semibold transition-all ${
                wakeLockActive
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Sun className={`w-4 h-4 shrink-0 ${wakeLockActive ? 'text-amber-400' : 'text-slate-400'}`} />
              <div>
                <p className="leading-tight text-[11px]">Stay Awake</p>
                <p className="text-[9px] font-normal text-slate-400">{wakeLockActive ? 'Always ON' : 'Standard'}</p>
              </div>
            </button>

            {/* Simulation Test */}
            <button
              onClick={() => { onToggleSimulation(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-xl border flex items-center gap-2 text-left text-xs font-semibold transition-all ${
                isSimulating
                  ? 'bg-white/20 text-white border-white/30'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0 text-slate-400" />
              <div>
                <p className="leading-tight text-[11px]">Test Riders</p>
                <p className="text-[9px] font-normal text-slate-400">{isSimulating ? 'Active (2)' : 'Simulate'}</p>
              </div>
            </button>

            {/* Convoy QR & Invite Link */}
            <button
              onClick={() => { onOpenInvite?.(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-xl border bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20 flex items-center gap-2 text-left text-xs font-semibold transition-all col-span-2"
            >
              <QrCode className="w-4 h-4 shrink-0 text-emerald-400" />
              <div>
                <p className="leading-tight text-[11px] font-bold">Invite Squad (QR & Link)</p>
                <p className="text-[9px] font-normal text-slate-400">Scan QR to join convoy instantly</p>
              </div>
            </button>

            {/* Crash Detection Simulator */}
            <button
              onClick={() => { onTestCrash?.(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-xl border bg-red-500/10 border-red-500/25 text-red-300 hover:bg-red-500/20 flex items-center gap-2 text-left text-xs font-semibold transition-all col-span-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
              <div>
                <p className="leading-tight text-[11px] font-bold">Test Crash Detection (Cruizr Safety)</p>
                <p className="text-[9px] font-normal text-slate-400">Trigger 30s impact countdown test</p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
