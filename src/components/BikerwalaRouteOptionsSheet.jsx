import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function BikerwalaRouteOptionsSheet({
  isOpen,
  destination,
  routeData,
  routeError,
  onContinueToDetails,
  onCancel
}) {
  if (!isOpen || !destination) return null;

  // Format hours and minutes
  const formatDuration = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const route = routeData && {
    title: 'Calculated route',
    durationStr: formatDuration(routeData.durationMins),
    distanceKm: `${routeData.distanceKm} km`
  };

  return (
    <div className="absolute bottom-3 left-0 right-0 z-[600] px-3 pointer-events-auto flex flex-col items-center animate-in slide-in-from-bottom duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl p-4 shadow-2xl border border-slate-100 space-y-3">
        {/* Top Drag Handle */}
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto" />

        {route ? (
          <div className="p-3.5 rounded-2xl border-2 border-[#FF5722] bg-white">
            <p className="text-base font-black text-[#FF5722]">{route.durationStr}</p>
            <p className="text-xs font-bold text-slate-900">{route.distanceKm}</p>
            <p className="text-[10px] font-semibold text-slate-500">{route.title}</p>
          </div>
        ) : (
          <p role="alert" className="text-sm text-red-600">{routeError || 'Route unavailable. Change the destination and try again.'}</p>
        )}

        {/* Big Coral Button: Continue to Details */}
        <button
          onClick={() => onContinueToDetails(route)}
          disabled={!route}
          className="w-full py-4 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-sm font-bold shadow-lg shadow-[#FF5722]/35 flex items-center justify-center gap-2 transition active:scale-98 disabled:opacity-50"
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