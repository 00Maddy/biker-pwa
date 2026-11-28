import React, { useState } from 'react';
import { Mic, MicOff, Radio, Volume2 } from 'lucide-react';
import { soundPlayer } from '../utils/audioAlert';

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
    soundPlayer.playMicOn();
    voiceService?.startPTT();
  };

  const handlePttUp = (e) => {
    if (!isPttMode) return;
    e.preventDefault();
    setIsHoldingPtt(false);
    soundPlayer.playMicOff();
    voiceService?.stopPTT();
  };

  if (!isVoiceActive) {
    return (
      <div className="px-3 pt-1 z-[500]">
        <div className="glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between text-xs border border-white/[0.08] shadow-lg">
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-semibold text-slate-300 tracking-tight">Mesh Intercom • Standby</span>
          </div>
          <button
            onClick={onStartIntercom}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-bold text-[11px] rounded-xl shadow-md transition-all flex items-center gap-1.5 btn-tactical"
          >
            <Mic className="w-3.5 h-3.5 text-slate-950" />
            <span>Connect Voice</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3 pt-1 z-[500]">
      <div className="glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between border border-white/[0.08] shadow-lg">
        {/* Left: Audio Equalizer & Active Speakers */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-0.5 h-4 px-1.5 py-0.5 rounded-lg bg-black/40 border border-white/5 shrink-0">
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-1' : 'bg-slate-600 h-1'}`} />
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-2' : 'bg-slate-600 h-1'}`} />
            <div className={`w-1 rounded-full ${activeSpeakerNames.length > 0 ? 'bg-emerald-400 eq-bar-3' : 'bg-slate-600 h-1'}`} />
          </div>

          <div className="min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              {isPttMode ? 'PTT Channel' : 'Hands-Free Mesh'}
            </div>
            <div className="text-xs font-semibold text-white truncate">
              {activeSpeakerNames.length > 0 ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Volume2 className="w-3 h-3 inline" />
                  {activeSpeakerNames.join(', ')} speaking...
                </span>
              ) : (
                <span className="text-slate-400 font-normal">Channel quiet</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5">
          {/* Mode Switcher */}
          <button
            onClick={onTogglePttMode}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase border transition-all ${
              isPttMode
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isPttMode ? 'PTT' : 'OPEN MIC'}
          </button>

          {/* Action Button */}
          {isPttMode ? (
            <button
              onMouseDown={handlePttDown}
              onMouseUp={handlePttUp}
              onTouchStart={handlePttDown}
              onTouchEnd={handlePttUp}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all select-none btn-tactical ${
                isHoldingPtt
                  ? 'bg-emerald-400 text-slate-950 rim-accent-emerald ring-2 ring-emerald-400/40'
                  : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isHoldingPtt ? 'Talking...' : 'Push to Talk'}</span>
            </button>
          ) : (
            <button
              onClick={onToggleMute}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all btn-tactical ${
                isMuted
                  ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isMuted ? 'Muted' : 'Live'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
