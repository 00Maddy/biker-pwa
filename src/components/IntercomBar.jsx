import React, { useState } from 'react';
import { Mic, MicOff, Radio, Volume2, ShieldAlert } from 'lucide-react';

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

  // Find who is currently speaking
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
      <div className="bg-[#121826] border-t border-white/10 px-4 py-2 flex items-center justify-between text-xs z-[500]">
        <div className="flex items-center gap-2 text-gray-400">
          <Radio className="w-4 h-4 text-tactical" />
          <span>Group Helmet Intercom: Offline</span>
        </div>
        <button
          onClick={onStartIntercom}
          className="px-3 py-1.5 bg-[#00E676] active:bg-[#00c864] text-black font-extrabold rounded-xl shadow-md btn-tactical flex items-center gap-1.5"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>START VOICE CALL</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#121826]/95 backdrop-blur-md border-t border-white/10 px-3 py-2 flex items-center justify-between z-[500]">
      {/* Left: Speaker Activity Indicator */}
      <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
        <div className="relative">
          <Radio
            className={`w-5 h-5 ${
              activeSpeakerNames.length > 0 ? 'text-[#00E676] animate-pulse' : 'text-gray-400'
            }`}
          />
          {activeSpeakerNames.length > 0 && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#00E676] animate-ping" />
          )}
        </div>

        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            {isPttMode ? 'PTT Intercom' : 'Open-Mic Intercom'}
          </div>
          <div className="text-xs font-extrabold text-white truncate flex items-center gap-1">
            {activeSpeakerNames.length > 0 ? (
              <span className="text-[#00E676] flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5 inline animate-bounce" />
                {activeSpeakerNames.join(', ')} speaking...
              </span>
            ) : (
              <span className="text-gray-400">Channel Quiet (3 Connected)</span>
            )}
          </div>
        </div>
      </div>

      {/* Center/Right: Intercom Controls (Glove-Friendly) */}
      <div className="flex items-center gap-2">
        {/* Mode Toggle (Hands-Free Open Mic vs PTT) */}
        <button
          onClick={onTogglePttMode}
          className={`px-2.5 py-2 rounded-xl text-[10px] font-bold border transition-all ${
            isPttMode
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-[#00E676]/20 text-[#00E676] border-[#00E676]/40'
          }`}
          title="Toggle Hands-Free Open Mic vs Push-to-Talk"
        >
          {isPttMode ? 'MODE: PTT' : 'MODE: OPEN'}
        </button>

        {/* GIANT MIC BUTTON */}
        {isPttMode ? (
          // PTT Button (Hold to talk)
          <button
            onMouseDown={handlePttDown}
            onMouseUp={handlePttUp}
            onTouchStart={handlePttDown}
            onTouchEnd={handlePttUp}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs flex items-center gap-1.5 transition-all shadow-lg select-none ${
              isHoldingPtt
                ? 'bg-[#00E676] text-black scale-105 shadow-[#00E676]/50 ring-4 ring-[#00E676]/30'
                : 'bg-tactical text-black shadow-amber-500/30'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>{isHoldingPtt ? 'TALKING...' : 'HOLD TO TALK'}</span>
          </button>
        ) : (
          // Hands-Free Toggle Mute Button
          <button
            onClick={onToggleMute}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs flex items-center gap-1.5 transition-all shadow-lg btn-tactical ${
              isMuted
                ? 'bg-[#1E293B] text-dangerred border border-dangerred/40'
                : 'bg-[#00E676] text-black shadow-[#00E676]/40 ring-4 ring-[#00E676]/30'
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 animate-pulse" />}
            <span>{isMuted ? 'MIC MUTED' : 'MIC LIVE'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
