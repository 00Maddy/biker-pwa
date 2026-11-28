import React, { useState } from 'react';
import { Map, CloudDownload, Wifi, Mountain, CheckCircle } from 'lucide-react';

export default function CruizrPreCacheModal({
  isOpen,
  destinationName = 'Destination',
  onConfirmCache,
  onSkip
}) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);

  if (!isOpen) return null;

  const handleDownload = () => {
    setDownloading(true);
    let p = 0;
    const interval = setInterval(() => {
      p += 15;
      if (p >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          onConfirmCache();
        }, 300);
      } else {
        setProgress(p);
      }
    }, 150);
  };

  return (
    <div className="fixed inset-0 z-[800] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 font-sans select-none animate-in fade-in duration-150">
      <div className="w-full max-w-sm bg-[#0B111E] border-2 border-sky-400 rounded-3xl p-6 shadow-2xl relative flex flex-col items-center text-center space-y-4">
        {/* Center Blue Map Icon Badge */}
        <div className="w-16 h-16 rounded-full bg-sky-950/80 border border-sky-400 flex items-center justify-center text-sky-400 shadow-lg shadow-sky-400/20">
          <Map className="w-8 h-8" />
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <h3 className="text-lg font-black text-white flex items-center justify-center gap-1.5">
            <span>🏔️</span>
            <span className="text-sky-400">Pre-Cache Offline Map?</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed px-1">
            Prepare for zero-cellular mountain zones on Solo Ride to <span className="font-bold text-white">{destinationName}</span>
          </p>
        </div>

        {/* Info Card */}
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-left">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-300">
            <CloudDownload className="w-4 h-4 text-orange-400 shrink-0" />
            <span>Estimated Route Cache: <strong className="text-orange-400">397.9 MB</strong></span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-300">
            <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Off-Grid Topo Mode: <strong className="text-emerald-400">100% Zero 4G Needed</strong></span>
          </div>
        </div>

        {/* Progress bar if downloading */}
        {downloading && (
          <div className="w-full space-y-1">
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-[#FF5722] h-full transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400">Downloading offline vector tiles... {progress}%</p>
          </div>
        )}

        {/* Buttons */}
        <div className="w-full space-y-2.5 pt-1">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full py-4 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-black shadow-lg shadow-[#FF5722]/40 flex items-center justify-center gap-2 transition active:scale-98 tracking-wide"
          >
            <span>📥 Download Offline Map (397.9 MB)</span>
          </button>

          <button
            onClick={onSkip}
            disabled={downloading}
            className="w-full py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-bold transition active:scale-98"
          >
            <span>Skip for Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}