import React, { useState } from 'react';
import { X, Music, Volume2, Mic, Wind, Sparkles, Play, Check } from 'lucide-react';
import { soundPlayer } from '../utils/audioAlert';

export default function BikerwalaHelmetMediaModal({
  isOpen,
  onClose,
  isPttMode,
  onTogglePttMode,
  volume = 80,
  onVolumeChange
}) {
  const [vol, setVol] = useState(volume);
  const [windFilter, setWindFilter] = useState(true);
  const [testedTone, setTestedTone] = useState(false);

  if (!isOpen) return null;

  const handleTestChirp = () => {
    soundPlayer.playRegroup();
    setTestedTone(true);
    setTimeout(() => setTestedTone(false), 1500);
  };

  const handleTestVoice = () => {
    soundPlayer.speak('Helmet audio connected. Wind noise suppression active.');
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      <div 
        className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-100 flex flex-col space-y-4 animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722]">
              <Music className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Helmet Audio & Media</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Volume Slider */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#FF5722]" />
              <span>Intercom & Media Volume</span>
            </span>
            <span className="font-mono text-[#FF5722]">{vol}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={vol}
            onChange={(e) => {
              const val = Number(e.target.value);
              setVol(val);
              onVolumeChange?.(val);
            }}
            className="w-full accent-[#FF5722] cursor-pointer"
          />
        </div>

        {/* Wind Noise Suppression & Highway Equalizer */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4 text-sky-500" />
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">Wind Noise Suppression</span>
                <span className="text-[10px] text-slate-500">Filters 60+ km/h helmet aerodynamic roar</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={windFilter}
              onChange={(e) => setWindFilter(e.target.checked)}
              className="w-5 h-5 accent-[#FF5722] rounded"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-2">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#FF5722]" />
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">Push-To-Talk (PTT) Mode</span>
                <span className="text-[10px] text-slate-500">{isPttMode ? 'Hold button to talk' : 'Open mic voice detection'}</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isPttMode}
              onChange={onTogglePttMode}
              className="w-5 h-5 accent-[#FF5722] rounded"
            />
          </div>
        </div>

        {/* Test Audio Controls */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleTestChirp}
            className="py-2.5 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            {testedTone ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Play className="w-3.5 h-3.5" />}
            <span>Test Chirp</span>
          </button>

          <button
            onClick={handleTestVoice}
            className="py-2.5 px-3 rounded-2xl bg-orange-50 hover:bg-orange-100 text-[#FF5722] text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Test Speech</span>
          </button>
        </div>
      </div>
    </div>
  );
}
