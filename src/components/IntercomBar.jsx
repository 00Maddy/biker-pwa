import React, { useState } from 'react';
import { Mic, MicOff, Radio, Volume2, ShieldAlert, Sparkles } from 'lucide-react';

export default function IntercomBar({
  voiceService,
  isVoiceActive,
  isMuted,
  isPttMode,
  speakingRiders,
  riders,
  onStartIntercom,
  onToggleMute,
  onTogglePttMode
}) {
  const [isHoldingPtt, setIsHoldingPtt] = useState(false);

  const activeSpeakerNames = [];
  speakingRiders?.forEach((speaking, peerId) => {
    if (speaking) {
      const rider = riders.get(peerId);
      if (rider) {
        activeSpeakerNames.push(rider.isSelf ? 'You' : rider.name);
      }
    }
  });

  const handlePttDown = (e) => {
    if (!isPttMode) return;
    e.preventDefault();
    setIsHoldingPtt(true);
    voiceService?.startPTT();
  };

  const handlePttUp = (e) => {
    if (!isPttMode) return;
    e.preventDefault();
    setIsHoldingPtt(false);
    voiceService?.stopPTT();
  };

  if (!isVoiceActive) {
    return (
      <div className="px-3 py-1.5 z-[500]">
        <div className="glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-gray-400 font-medium">
            <Radio className="w-4 h-4 text-amber-400" />
            <span>Helmet Voice Mesh: Standby</span>
          </div>
          <button
            onClick={onStartIntercom}
            className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 active:from-emerald-600 active:to-teal-600 text-black font-black text-xs rounded-xl shadow-md neon-glow-green btn-tactical flex items-center gap-1.5"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>CONNECT VOICE</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3 py-1 z-[500]">
      <div className="glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between shadow-xl">
        {/* Left: Animated Audio Equalizer Waveform Island */}
        <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
          {/* Animated Wave Bars */}
          <div className="flex items-center gap-0.5 h-5 px-1.5 py-0.5 rounded-lg bg-black/40 border border-white/5">
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-1' : 'bg-gray-600 h-1'}`} />
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-2' : 'bg-gray-600 h-1'}`} />
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-3' : 'bg-gray-600 h-1'}`} />
          </div>

          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <span>{isPttMode ? 'PTT Channel' : 'Hands-Free Intercom'}</span>
            </div>
            <div className="text-xs font-black text-white truncate">
              {activeSpeakerNames.length > 0 ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5 inline animate-bounce" />
                  {activeSpeakerNames.join(', ')} speaking...
                </span>
              ) : (
                <span className="text-gray-400">Channel Quiet</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2">
          {/* Mode Switcher */}
          <button
            onClick={onTogglePttMode}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black tracking-wider uppercase border transition-all ${
              isPttMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            }`}
          >
            {isPttMode ? 'PTT' : 'OPEN MIC'}
          </button>

          {/* Giant Glove Mic Action */}
          {isPttMode ? (
            <button
              onMouseDown={handlePttDown}
              onMouseUp={handlePttUp}
              onTouchStart={handlePttDown}
              onTouchEnd={handlePttUp}
              className={`px-4 py-2.5 rounded-2xl font-black text-xs flex items-center gap-1.5 transition-all shadow-lg select-none ${
                isHoldingPtt
                  ? 'bg-emerald-400 text-black scale-105 neon-glow-green ring-4 ring-emerald-400/30'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-amber-500/30'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{isHoldingPtt ? 'TALKING...' : 'HOLD MIC'}</span>
            </button>
          ) : (
            <button
              onClick={onToggleMute}
              className={`px-4 py-2 rounded-2xl font-black text-xs flex items-center gap-1.5 transition-all shadow-lg btn-tactical ${
                isMuted
                  ? 'bg-slate-800 text-red-400 border border-red-500/40 shadow-inner'
                  : 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-black neon-glow-green'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 animate-pulse" />}
              <span>{isMuted ? 'MUTED' : 'LIVE'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
