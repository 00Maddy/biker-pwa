import React, { useState } from 'react';
import { ArrowLeft, Clock, Navigation, Check } from 'lucide-react';

export default function CruizrRouteOptionsSheet({
  isOpen,
  destination,
  routeData,
  onContinueToDetails,
  onCancel
}) {
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  if (!isOpen || !destination) return null;

  const baseDistance = parseFloat(routeData?.distanceKm) || 12.5;
  const baseDurationMins = parseInt(routeData?.durationMins) || 25;

  // Format hours and minutes
  const formatDuration = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  // Generate realistic route alternatives matching screenshot 14.45.22
  const routes = [
    {
      id: 'fastest',
      title: 'Fastest Route',
      tag: 'Fastest',
      durationStr: formatDuration(baseDurationMins),
      distanceKm: `${baseDistance.toFixed(1)} km`,
      isFastest: true
    },
    {
      id: 'alt-1',
      title: 'Alternative 2 (Via Expressway)',
      tag: 'Alt',
      durationStr: formatDuration(Math.round(baseDurationMins * 1.08)),
      distanceKm: `${(baseDistance * 1.03).toFixed(1)} km`,
      isFastest: false
    },
    {
      id: 'alt-2',
      title: 'Alternative 3 (Scenic Ghat Pass)',
      tag: 'Alt',
      durationStr: formatDuration(Math.round(baseDurationMins * 1.15)),
      distanceKm: `${(baseDistance * 1.09).toFixed(1)} km`,
      isFastest: false
    }
  ];

  return (
    <div className="absolute bottom-3 left-0 right-0 z-[600] px-3 pointer-events-auto flex flex-col items-center animate-in slide-in-from-bottom duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl p-4 shadow-2xl border border-slate-100 space-y-3">
        {/* Top Drag Handle */}
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto" />

        {/* Route Carousel Cards Matching Screenshot 14.45.22 */}
        <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar py-1">
          {routes.map((rt, idx) => {
            const isSelected = selectedRouteIdx === idx;
            return (
              <div
                key={rt.id}
                onClick={() => setSelectedRouteIdx(idx)}
                className={`min-w-[140px] flex-1 p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between select-none ${
                  isSelected
                    ? 'border-[#FF5722] bg-white shadow-md shadow-[#FF5722]/10 scale-[1.02]'
                    : 'border-slate-100 bg-[#F8FAFC] hover:border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className={`text-base font-black ${isSelected ? 'text-[#FF5722]' : 'text-slate-800'}`}>
                    {rt.durationStr}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                      rt.isFastest
                        ? 'bg-[#FF5722] text-white'
                        : 'border border-slate-300 text-slate-500 bg-white'
                    }`}
                  >
                    {rt.tag}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-900 leading-tight">
                    {rt.distanceKm}
                  </p>
                  <p className={`text-[10px] font-semibold mt-0.5 truncate ${isSelected ? 'text-[#FF5722]' : 'text-slate-500'}`}>
                    {rt.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Big Coral Button: Continue to Details */}
        <button
          onClick={() => onContinueToDetails(routes[selectedRouteIdx])}
          className="w-full py-4 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-sm font-bold shadow-lg shadow-[#FF5722]/35 flex items-center justify-center gap-2 transition active:scale-98"
        >
          <span>Continue to Details</span>
        </button>

        {/* Cancel Button */}
        <button
          onClick={onCancel}
          className="w-full py-2.5 rounded-2xl text-slate-500 hover:text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Change Destination / Cancel</span>
        </button>
      </div>
    </div>
  );
}