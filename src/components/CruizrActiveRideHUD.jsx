import React, { useState, useEffect } from 'react';
import { 
  ArrowUp, ArrowRight, ArrowLeft, Navigation, X, 
  Square, Pause, Play, AlertTriangle, Crosshair, 
  Sun, Moon, Box, Layers, Music, Droplets, Eye, Zap, 
  Volume2, Coffee, Fuel
} from 'lucide-react';
import { soundPlayer } from '../utils/audioAlert';

export default function CruizrActiveRideHUD({
  isActive,
  destination,
  activeRoute,
  currentTurn,
  mySpeed = 0,
  weather,
  myBattery,
  onStopRide,
  onRecenter,
  onToggleTraffic,
  onOpenIntercom,
  onOpenMedia,
  onTriggerSOS
}) {
  const [isPaused, setIsPaused] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [mapMode3D, setMapMode3D] = useState(false);
  const [mapTheme, setMapTheme] = useState('Day'); // 'Day' or 'Night'
  const [skipStop, setSkipStop] = useState(false);

  if (!isActive || !destination) return null;

  const currentStop = destination.stops?.find((s, idx) => !skipStop && s.name);

  // Turn maneuver icon helper
  const getTurnIcon = () => {
    if (!currentTurn) return <ArrowUp className="w-6 h-6 text-emerald-600" />;
    const mod = currentTurn.modifier || '';
    if (mod.includes('right')) return <ArrowRight className="w-6 h-6 text-emerald-600" />;
    if (mod.includes('left')) return <ArrowLeft className="w-6 h-6 text-emerald-600" />;
    return <ArrowUp className="w-6 h-6 text-emerald-600" />;
  };

  const handlePauseToggle = () => {
    const next = !isPaused;
    setIsPaused(next);
    if (next) {
      soundPlayer.speak('Ride paused.');
    } else {
      soundPlayer.speak('Resuming ride.');
    }
  };

  const handleConfirmEnd = () => {
    setShowEndConfirm(false);
    setIsPaused(false);
    onStopRide();
  };

  return (
    <>
      {/* 1. TOP WEATHER & TELEMETRY HUD MATCHING SCREENSHOT 14.45.24 */}
      <div className="absolute top-2 left-2 right-2 z-[550] pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl px-3 py-2 shadow-md border border-slate-200/90 flex items-center justify-between text-xs font-bold text-slate-800">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-amber-500">☀️</span>
            <span>{weather?.temperature || '28'}°C</span>
            <span className="text-slate-400 font-normal truncate hidden sm:inline">
              {weather?.description || 'Clear road'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500 text-[11px] font-semibold flex items-center gap-1">
              💨 17 km/h <span className="hidden sm:inline">Wind</span>
            </span>
            <span className="text-sky-600 text-[11px] font-semibold flex items-center gap-1">
              🌧️ 10%
            </span>
            <span className="flex items-center gap-1 text-[10px] text-emerald-600 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
            {myBattery && (
              <span className="text-slate-600 text-[11px] font-semibold flex items-center gap-0.5">
                🔋 {myBattery.level}%
              </span>
            )}
          </div>
        </div>

        {/* 2. TURN-BY-TURN MANEUVER CARD MATCHING SCREENSHOT 14.45.24 */}
        <div className="mt-2 bg-white rounded-3xl p-3.5 shadow-xl border border-slate-200/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Green Circular Turn Icon */}
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              {getTurnIcon()}
            </div>

            <div className="min-w-0">
              <p className="text-base font-black text-slate-900 leading-tight">
                {currentTurn ? `${currentTurn.distance} m` : '80 m'}
              </p>
              <p className="text-xs font-bold text-slate-700 truncate leading-snug">
                {currentTurn ? currentTurn.instruction : 'Head toward destination'}
              </p>
              <p className="text-[10px] font-medium text-slate-400 truncate">
                ↳ Then continue straight
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowEndConfirm(true)}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3. INTERMEDIATE STOP BANNER IF WAYPOINT ACTIVE */}
        {currentStop && (
          <div className="mt-1.5 bg-[#B45309] text-white rounded-2xl px-3 py-1.5 flex items-center justify-between shadow-md text-xs font-bold">
            <span className="flex items-center gap-1.5 truncate">
              ☕ Stop: {currentStop.name}
            </span>
            <button
              onClick={() => setSkipStop(true)}
              className="text-[11px] underline opacity-90 hover:opacity-100 ml-2 whitespace-nowrap"
            >
              Skip
            </button>
          </div>
        )}
      </div>

      {/* 4. FLOATING RIGHT STACK BUTTONS MATCHING SCREENSHOT 14.45.24 */}
      <div className="absolute right-3 top-48 z-[540] flex flex-col space-y-2 pointer-events-auto">
        <button
          onClick={onOpenIntercom}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center text-sky-500 hover:bg-slate-50 transition active:scale-95"
          title="Voice Mesh Intercom"
        >
          <Zap className="w-5 h-5" />
        </button>

        <button
          onClick={onToggleTraffic}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center text-slate-700 hover:bg-slate-50 transition active:scale-95"
          title="Toggle Traffic"
        >
          <Eye className="w-5 h-5" />
        </button>

        <button
          onClick={() => soundPlayer.speak('Rain glove swipe active.')}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center text-orange-500 hover:bg-slate-50 transition active:scale-95"
          title="Rain / Glove Mode"
        >
          <Droplets className="w-5 h-5" />
        </button>

        <button
          onClick={onOpenMedia}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center text-slate-700 hover:bg-slate-50 transition active:scale-95"
          title="Helmet Media"
        >
          <Music className="w-5 h-5" />
        </button>
      </div>

      {/* 5. FLOATING TOOLBAR ABOVE DASHBOARD: Re-center, Day, 3D, Default */}
      <div className="absolute bottom-60 left-0 right-0 z-[540] px-3 flex items-center justify-center pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md rounded-full px-2 py-1.5 shadow-lg border border-slate-200 flex items-center gap-1.5">
          <button
            onClick={onRecenter}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold text-[#FF5722] hover:bg-orange-50 flex items-center gap-1 transition"
          >
            <span>➤</span>
            <span>Re-center</span>
          </button>
          <div className="w-px h-3 bg-slate-200" />
          <button
            onClick={() => setMapTheme(t => t === 'Day' ? 'Night' : 'Day')}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 transition"
          >
            {mapTheme === 'Day' ? <Sun className="w-3 h-3 text-amber-500" /> : <Moon className="w-3 h-3 text-indigo-500" />}
            <span>{mapTheme}</span>
          </button>
          <div className="w-px h-3 bg-slate-200" />
          <button
            onClick={() => setMapMode3D(m => !m)}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 transition"
          >
            <Box className="w-3 h-3 text-sky-500" />
            <span>{mapMode3D ? '2D' : '3D'}</span>
          </button>
          <div className="w-px h-3 bg-slate-200" />
          <button
            onClick={onRecenter}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 transition"
          >
            <Layers className="w-3 h-3 text-slate-500" />
            <span>Default</span>
          </button>
        </div>
      </div>

      {/* 6. BOTTOM RIDE DASHBOARD MATCHING SCREENSHOT 14.45.24 */}
      <div className="absolute bottom-0 left-0 right-0 z-[550] bg-white rounded-t-3xl p-4 shadow-2xl border-t border-slate-200 pointer-events-auto">
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />

        <div className="grid grid-cols-3 items-center text-center">
          {/* Left: Distance Left */}
          <div className="bg-[#F8FAFC] border border-slate-100 rounded-2xl p-2.5">
            <span className="text-xl">🛣️</span>
            <p className="text-base font-black text-slate-900 mt-1">
              {activeRoute?.distanceKm || '360'} <span className="text-xs font-bold text-slate-500">km</span>
            </p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Distance Left
            </p>
          </div>

          {/* Center: Circular Speedometer Arc */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 flex items-center justify-center">
              {/* Speedometer Arc SVG */}
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#FF5722"
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * Math.min(mySpeed, 120)) / 120}
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              </svg>

              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {Math.round(mySpeed)}
                </span>
                <span className="text-[10px] font-bold text-slate-400">km/h</span>
              </div>
            </div>
            <p className="text-[9px] font-bold text-slate-400 mt-0.5">
              Speed Limit 60 km/h
            </p>
          </div>

          {/* Right: ETA & Time Left */}
          <div className="bg-[#F8FAFC] border border-slate-100 rounded-2xl p-2.5">
            <div className="flex items-center justify-center gap-1 text-slate-700">
              <span className="text-xs">🏁</span>
              <span className="text-xs font-black">9:12 pm</span>
            </div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
              ETA
            </p>
            <div className="border-t border-slate-200/80 my-1.5" />
            <p className="text-xs font-black text-slate-900">
              {activeRoute?.durationMins ? `${Math.floor(activeRoute.durationMins/60)}h ${activeRoute.durationMins%60}m` : '6h 31m'}
            </p>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
              Time Left
            </p>
          </div>
        </div>

        {/* 3 Bottom Action Circles: Stop | Pause | SOS */}
        <div className="flex items-center justify-around pt-4 pb-1">
          {/* Stop Button */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => setShowEndConfirm(true)}
              className="w-14 h-14 rounded-full border-2 border-[#FF5722] bg-white hover:bg-orange-50 text-[#FF5722] flex items-center justify-center shadow-md active:scale-95 transition"
            >
              <Square className="w-5 h-5 fill-[#FF5722]" />
            </button>
            <span className="text-[11px] font-bold text-slate-700 mt-1">Stop</span>
          </div>

          {/* Pause / Resume Button */}
          <div className="flex flex-col items-center">
            <button
              onClick={handlePauseToggle}
              className="w-16 h-16 rounded-full bg-[#FF5722] hover:bg-[#F4511E] text-white flex items-center justify-center shadow-xl shadow-[#FF5722]/35 active:scale-95 transition"
            >
              {isPaused ? <Play className="w-7 h-7 fill-white ml-0.5" /> : <Pause className="w-7 h-7 fill-white" />}
            </button>
            <span className="text-[11px] font-bold text-slate-700 mt-1">{isPaused ? 'Resume' : 'Pause'}</span>
          </div>

          {/* SOS Button */}
          <div className="flex flex-col items-center">
            <button
              onClick={onTriggerSOS}
              className="w-14 h-14 rounded-full border-2 border-red-500 bg-white hover:bg-red-50 text-red-500 flex items-center justify-center shadow-md active:scale-95 transition"
            >
              <AlertTriangle className="w-6 h-6 fill-red-500 text-white" />
            </button>
            <span className="text-[11px] font-bold text-slate-700 mt-1">SOS</span>
          </div>
        </div>
      </div>

      {/* 7. RIDE PAUSED OVERLAY MATCHING SCREENSHOT 14.45.23 (1) */}
      {isPaused && (
        <div className="fixed inset-0 z-[600] bg-black/75 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in select-none">
          {/* Orange Pause Circle */}
          <div className="w-24 h-24 rounded-full bg-[#FF5722] text-white flex items-center justify-center shadow-2xl shadow-[#FF5722]/40 mb-4 animate-bounce">
            <Pause className="w-10 h-10 fill-white" />
          </div>

          <h2 className="text-2xl font-black text-white tracking-tight uppercase mb-1">
            RIDE PAUSED
          </h2>
          <p className="text-sm font-semibold text-slate-300 mb-6">
            Ready to get back on the road?
          </p>

          <button
            onClick={() => setIsPaused(false)}
            className="w-full max-w-xs py-4 rounded-full bg-[#FF5722] hover:bg-[#F4511E] text-white text-sm font-black shadow-xl shadow-[#FF5722]/40 flex items-center justify-center gap-2 active:scale-98 transition tracking-wider uppercase"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>Resume Ride</span>
          </button>
        </div>
      )}

      {/* 8. END RIDE CONFIRMATION MODAL MATCHING SCREENSHOT 14.45.23 (2) */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-[650] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-slate-900 leading-tight">
              End Ride
            </h3>
            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              Are you sure you want to end this ride for everyone?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-xl transition"
              >
                CANCEL
              </button>

              <button
                type="button"
                onClick={handleConfirmEnd}
                className="px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-xl transition"
              >
                END RIDE
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}