import React from 'react';
import { Play, Square, Navigation, Clock, MapPin, AlertCircle } from 'lucide-react';

export default function BikerwalaRideRecoveryBanner({
  savedRide,
  onResume,
  onDiscard
}) {
  if (!savedRide || !savedRide.destination) return null;

  const destName = savedRide.destination.name || 'Your Destination';
  const startTime = savedRide.startTime || Date.now();
  const elapsedMinutes = Math.max(1, Math.round((Date.now() - startTime) / 60000));
  const stopsCount = savedRide.destination.stops?.length || 0;

  return (
    <div className="fixed top-3 left-3 right-3 z-[999] pointer-events-auto max-w-md mx-auto animate-in slide-in-from-top-4 duration-300 select-none">
      <div className="bg-[#0B111E]/95 backdrop-blur-md border-2 border-[#FF5722] rounded-3xl p-4 shadow-2xl shadow-black/60 text-white space-y-3">
        {/* Header with Pulsing Beacon */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF5722] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FF5722]" />
            </span>
            <span className="text-[10px] font-black tracking-widest text-[#FF5722] uppercase">
              Active Ride Detected (Recovered)
            </span>
          </div>

          <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>Started {elapsedMinutes}m ago</span>
          </span>
        </div>

        {/* Destination & Route Summary */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-[#FF5722] shrink-0">
              <Navigation className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-black text-white truncate leading-snug">
                {destName}
              </h4>
              <p className="text-[10px] text-slate-400 truncate">
                {stopsCount > 0 ? `Via ${stopsCount} intermediate stop${stopsCount > 1 ? 's' : ''}` : 'Direct Cruise'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons: Resume or Discard */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {/* Resume Button */}
          <button
            onClick={onResume}
            className="py-3 px-3 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-black shadow-lg shadow-[#FF5722]/35 flex items-center justify-center gap-1.5 transition active:scale-98 uppercase tracking-wider"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Resume Ride</span>
          </button>

          {/* Discard Button */}
          <button
            onClick={onDiscard}
            className="py-3 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-98"
          >
            <Square className="w-3.5 h-3.5" />
            <span>End / Discard</span>
          </button>
        </div>
      </div>
    </div>
  );
}