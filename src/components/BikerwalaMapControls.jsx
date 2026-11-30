import React from 'react';
import { Zap, Eye, EyeOff, Droplets, Music, Mic, Crosshair } from 'lucide-react';
import MapViewToggle from './MapViewToggle';

export default function BikerwalaMapControls({
  onOpenIntercom,
  onRecenter,
  onToggleTraffic,
  showTraffic,
  onOpenWeather,
  onOpenMediaControls,
  isIntercomConnected,
  isMicActive,
  discoveryMode,
  mapMode,
  onChangeMapMode,
  mapLoading
}) {
  return (
    <>
      {/* Right Circular Action Dock */}
      <div className={`absolute right-3 ${discoveryMode ? 'top-44' : 'top-28 sm:top-24'} z-[500] flex flex-col items-center gap-2.5`}>
        {/* Quick Intercom Bolt */}
        <button
          onClick={onOpenIntercom}
          className="w-11 h-11 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-sky-500 hover:bg-slate-50 active:scale-95 transition"
          title="Quick Intercom"
        >
          <Zap className="w-5 h-5 fill-sky-400 text-sky-500" />
        </button>

        {/* Recenter & Traffic Toggle */}
        <button
          onClick={onRecenter}
          className="w-11 h-11 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition"
          title="Recenter GPS Position"
        >
          <Crosshair className="w-5 h-5 text-slate-700" />
        </button>

        {/* Rain Radar / Weather Button */}
        <button
          onClick={onOpenWeather}
          className="w-11 h-11 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-orange-500 hover:bg-slate-50 active:scale-95 transition"
          title="Rain Radar & Weather"
        >
          <Droplets className="w-5 h-5 text-[#FF5722]" />
        </button>

        {/* Music & Helmet Media Controls */}
        <button
          onClick={onOpenMediaControls}
          className="w-11 h-11 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition"
          title="Helmet Audio & Music"
        >
          <Music className="w-5 h-5 text-slate-800" />
        </button>
        <MapViewToggle mode={mapMode} onChange={onChangeMapMode} loading={mapLoading} />
      </div>

      {/* Floating Bottom-Right Mic Button */}
      <div className="absolute right-4 bottom-20 sm:bottom-24 z-[500]">
        <button
          onClick={onOpenIntercom}
          className={`relative w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-transform active:scale-90 ${
            isMicActive
              ? 'bg-red-500 text-white animate-pulse shadow-red-500/40'
              : 'bg-[#9C4127] text-white hover:bg-[#83331D]'
          }`}
          title="Helmet Voice Mesh / Push to Talk"
        >
          <Mic className="w-7 h-7" />

          {/* Green Live Status Indicator Badge */}
          <span
            className={`absolute top-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${
              isIntercomConnected ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
        </button>
      </div>
    </>
  );
}
