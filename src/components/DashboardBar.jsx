import React, { useState, useRef, useEffect } from 'react';
import { 
  Battery, Users, Sun, HeartPulse, BarChart3, Cloud, 
  User, MoreVertical, X, Activity 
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
      <div className="glass-panel border-b border-white/10 px-2.5 sm:px-4 py-2 flex items-center justify-between text-white shadow-2xl select-none">
        {/* Left: Modern Digital Odometer HUD */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex items-baseline gap-1 bg-black/40 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl border border-white/10 shadow-inner">
            <span className="text-xl sm:text-3xl font-black font-mono tracking-tight text-white leading-none drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]">
              {mySpeed != null ? mySpeed : 0}
            </span>
            <span className="text-[9px] sm:text-[10px] font-extrabold text-amber-400 tracking-wider">KM/H</span>
          </div>

          {myBattery != null && (
            <div className="hidden xs:flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-xl bg-white/5 border border-white/5 text-[10px] sm:text-[11px] font-mono font-bold text-gray-300">
              <Battery className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${myBattery < 20 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`} />
              <span>{myBattery}%</span>
            </div>
          )}
        </div>

        {/* Center: Glowing Squad Status Island */}
        <div
          onClick={onOpenRoster}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full border cursor-pointer transition-all duration-300 glass-pill shrink-0 ${
            riderCount >= 2
              ? 'border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
              : 'border-white/15'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <span
              className={`w-2 h-2 rounded-full ${
                riderCount >= 2
                  ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]'
                  : 'bg-cyan-400 animate-ping'
              }`}
            />
          </div>

          <span className="font-mono text-[11px] sm:text-xs font-black tracking-wider text-amber-400 drop-shadow-sm">
            {roomCode}
          </span>

          <div className="flex items-center gap-1 text-[11px] sm:text-xs text-gray-200 font-extrabold pl-1.5 border-l border-white/15">
            <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400" />
            <span>{riderCount}</span>
            <span className="hidden sm:inline">{riderCount === 1 ? 'RIDER' : 'RIDERS'}</span>
          </div>
        </div>

        {/* Right: Modern Instrument Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Always Visible: ICE Emergency Profile Button */}
          <button
            onClick={onOpenIce}
            className="p-1.5 sm:p-2 rounded-2xl bg-red-500/20 active:bg-red-500/40 border border-red-500/40 text-red-400 hover:text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.25)] flex items-center justify-center"
            title="ICE Emergency Card"
          >
            <HeartPulse className="w-4 h-4 text-red-400 animate-pulse" />
          </button>

          {/* Desktop/Tablet View: All Controls Inline */}
          <div className="hidden lg:flex items-center gap-1.5">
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
              <img src={user.photoURL} alt="Profile" className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover" />
            ) : (
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>

          {/* Mobile Tools Menu Toggle Button (Visible on mobile/tablet) */}
          <button
            onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
            className={`lg:hidden p-1.5 sm:p-2 rounded-2xl border transition-all relative ${
              isToolsMenuOpen || isGloveModeOpen || isVoiceCommandsActive || wakeLockActive
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                : 'glass-button text-gray-300 hover:text-white'
            }`}
            title="Open Rider Tools Menu"
          >
            {isToolsMenuOpen ? <X className="w-4 h-4" /> : <MoreVertical className="w-4 h-4" />}
            {(isGloveModeOpen || isVoiceCommandsActive || wakeLockActive || isSimulating) && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full border-2 border-[#0B0F19]" />
            )}
          </button>
        </div>
      </div>

      {/* Floating Mobile Tools Drawer / Menu */}
      {isToolsMenuOpen && (
        <div
          ref={menuRef}
          className="lg:hidden absolute right-2 top-full mt-2 w-72 max-w-[calc(100vw-1rem)] bg-[#0D1322]/95 backdrop-blur-2xl border border-white/15 rounded-3xl p-3 shadow-2xl z-[700] flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-center justify-between px-2 pb-2 border-b border-white/10 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <span>Rider Controls & Tools</span>
            <button onClick={() => setIsToolsMenuOpen(false)} className="text-gray-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Glove Mode */}
            <button
              onClick={() => { onToggleGloveMode(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-bold transition-all ${
                isGloveModeOpen
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md'
                  : 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10'
              }`}
            >
              <span className="text-base">🧤</span>
              <div>
                <p className="leading-tight">Glove Mode</p>
                <p className="text-[10px] font-normal opacity-80">{isGloveModeOpen ? 'Active' : 'Off'}</p>
              </div>
            </button>

            {/* Voice Commands */}
            <button
              onClick={() => { onToggleVoiceCommands(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-bold transition-all ${
                isVoiceCommandsActive
                  ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400/50 shadow-md'
                  : 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10'
              }`}
            >
              <span className="text-base">🗣️</span>
              <div>
                <p className="leading-tight">Voice Cmds</p>
                <p className="text-[10px] font-normal opacity-80">{isVoiceCommandsActive ? 'Listening' : 'Off'}</p>
              </div>
            </button>

            {/* Trip Stats */}
            <button
              onClick={() => { onOpenTripStats(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-2xl border bg-white/5 border-white/10 text-cyan-300 hover:bg-white/10 flex items-center gap-2.5 text-left text-xs font-bold transition-all"
            >
              <BarChart3 className="w-4 h-4 shrink-0 text-cyan-400" />
              <div>
                <p className="leading-tight">Trip Stats</p>
                <p className="text-[10px] font-normal text-gray-400">GPX & Elevation</p>
              </div>
            </button>

            {/* Cloud Archive */}
            <button
              onClick={() => { onOpenCloud(); setIsToolsMenuOpen(false); }}
              className="p-2.5 rounded-2xl border bg-white/5 border-white/10 text-blue-300 hover:bg-white/10 flex items-center gap-2.5 text-left text-xs font-bold transition-all"
            >
              <Cloud className="w-4 h-4 shrink-0 text-blue-400" />
              <div>
                <p className="leading-tight">Cloud Sync</p>
                <p className="text-[10px] font-normal text-gray-400">Multi-day logs</p>
              </div>
            </button>

            {/* Screen Awake */}
            <button
              onClick={() => { onToggleWakeLock(); }}
              className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-bold transition-all ${
                wakeLockActive
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-md'
                  : 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10'
              }`}
            >
              <Sun className={`w-4 h-4 shrink-0 ${wakeLockActive ? 'text-amber-400' : 'text-gray-400'}`} />
              <div>
                <p className="leading-tight">Keep Awake</p>
                <p className="text-[10px] font-normal opacity-80">{wakeLockActive ? 'Screen ON' : 'Auto-lock'}</p>
              </div>
            </button>

            {/* Simulation Test */}
            <button
              onClick={() => { onToggleSimulation(); setIsToolsMenuOpen(false); }}
              className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left text-xs font-bold transition-all ${
                isSimulating
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md'
                  : 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <div>
                <p className="leading-tight">Test Riders</p>
                <p className="text-[10px] font-normal opacity-80">{isSimulating ? 'SIM: ON' : 'Simulate 2'}</p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
