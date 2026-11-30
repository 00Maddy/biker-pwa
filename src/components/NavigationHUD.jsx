import React from 'react';
import {
  Navigation,
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  RotateCw,
  RefreshCw,
  ExternalLink,
  X,
  Compass,
  MapPin
} from 'lucide-react';

export default function NavigationHUD({
  activeRoute,
  currentTurn,
  isRerouting,
  onStopNavigation,
  onOpenGoogleMaps
}) {
  if (!activeRoute) return null;

  // Render direction icon based on maneuver type
  const renderManeuverIcon = (modifier, type) => {
    if (type === 'roundabout') return <RotateCw className="w-8 h-8 text-amber-400 animate-spin-slow" />;
    if (modifier?.includes('right')) return <CornerUpRight className="w-8 h-8 text-amber-400 stroke-[3]" />;
    if (modifier?.includes('left')) return <CornerUpLeft className="w-8 h-8 text-amber-400 stroke-[3]" />;
    if (type === 'arrive') return <MapPin className="w-8 h-8 text-emerald-400 stroke-[3]" />;
    return <ArrowUp className="w-8 h-8 text-amber-400 stroke-[3]" />;
  };

  const step = currentTurn?.step || activeRoute.steps?.[0];
  const distanceToTurn = currentTurn?.distanceToTurn != null ? `${currentTurn.distanceToTurn} m` : 'Ahead';

  return (
    <div className="absolute top-2 left-3 right-3 sm:left-6 sm:right-6 z-[650] max-w-lg mx-auto">
      <div className="glass-panel border-2 border-amber-400/40 rounded-3xl p-3.5 shadow-[0_10px_35px_rgba(0,0,0,0.6)] text-white backdrop-blur-xl animate-in slide-in-from-top-3">
        {/* Re-routing Animated Warning */}
        {isRerouting ? (
          <div className="flex items-center gap-3 py-1 px-2 text-cyan-300">
            <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
            <div>
              <div className="text-xs font-black uppercase tracking-wider">Off-Route Detected</div>
              <div className="text-[11px] text-gray-300">Recalculating optimal bike path...</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            {/* Maneuver Arrow & Distance */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-13 h-13 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 shadow-inner">
                {renderManeuverIcon(step?.modifier, step?.type)}
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black font-mono text-amber-400 leading-tight">
                    {distanceToTurn}
                  </span>
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase">
                    {activeRoute.distanceKm} KM ROUTE
                  </span>
                </div>
                <div className="text-xs font-bold text-white truncate drop-shadow-sm">
                  {step?.instruction || 'Follow route to destination'}
                </div>
                <div className="text-[10px] text-emerald-400 font-mono font-bold">
                  Route estimate: ~{activeRoute.durationMins} mins
                </div>
              </div>
            </div>

            {/* Actions: Google Maps Deep Link & Exit */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onOpenGoogleMaps}
                className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-lg border border-blue-400/30 transition-all cursor-pointer"
                title="Launch in Native Google Maps"
              >
                <span>Maps</span>
                <ExternalLink className="w-3 h-3" />
              </button>

              <button
                onClick={onStopNavigation}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-gray-400 hover:text-white border border-white/10 transition-all cursor-pointer"
                title="End Navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
