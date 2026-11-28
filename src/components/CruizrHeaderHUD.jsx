import React from 'react';
import { Sun, Wind, CloudRain, Battery, Search, X } from 'lucide-react';

export default function CruizrHeaderHUD({
  weather,
  myBattery,
  mySpeed,
  destination,
  onOpenDestinationModal,
  onClearDestination,
  onOpenWeatherModal
}) {
  const hasWeather = weather != null && weather.temperature != null;
  const temp = hasWeather ? Math.round(weather.temperature) : null;
  const condition = hasWeather ? weather.condition : 'GPS Active';
  const wind = hasWeather && weather.windSpeed != null ? Math.round(weather.windSpeed) : null;
  const rain = hasWeather && weather.rainProbability != null ? Math.round(weather.rainProbability) : null;
  const batteryPct = myBattery != null ? myBattery : 100;

  return (
    <div className="absolute top-2 left-0 right-0 z-[500] px-3 flex flex-col items-center gap-2 pointer-events-none">
      {/* Top Cruizr Weather & Telemetry Pill */}
      <div 
        onClick={onOpenWeatherModal}
        className="pointer-events-auto cursor-pointer bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-200/90 shadow-md flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-medium text-slate-700 transition hover:bg-white active:scale-98"
      >
        {/* Real-time Weather or Live GPS indicator */}
        <div className="flex items-center gap-1 text-slate-800">
          <Sun className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
          {temp != null ? (
            <>
              <span className="font-bold">{temp}°C</span>
              <span className="text-slate-500 hidden xs:inline max-w-[110px] truncate">{condition}</span>
            </>
          ) : (
            <span className="text-slate-600 font-semibold">{condition}</span>
          )}
        </div>

        {wind != null && (
          <>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1 text-teal-600">
              <Wind className="w-3.5 h-3.5 shrink-0" />
              <span>{wind} km/h Wind</span>
            </div>
          </>
        )}

        {rain != null && (
          <>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <div className="hidden sm:flex items-center gap-1 text-sky-600">
              <CloudRain className="w-3.5 h-3.5 shrink-0" />
              <span>{rain}% Rain</span>
            </div>
          </>
        )}

        <span className="text-slate-300">|</span>

        {/* Live Indicator */}
        <div className="flex items-center gap-1 text-emerald-600 font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>LIVE</span>
        </div>

        {batteryPct != null && (
          <>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1 font-mono font-bold text-amber-600">
              <Battery className={`w-3.5 h-3.5 ${batteryPct < 20 ? 'text-red-500' : 'text-amber-500'}`} />
              <span>{batteryPct}%</span>
            </div>
          </>
        )}
      </div>

      {/* Cruizr Floating 'Where to?' Search Capsule */}
      <div 
        onClick={onOpenDestinationModal}
        className="pointer-events-auto cursor-pointer w-full max-w-md bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-lg px-3.5 py-2.5 flex items-center justify-between gap-3 transition hover:shadow-xl active:scale-[0.99]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 shrink-0">
            <Search className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
              {destination ? destination.name : 'Where to?'}
            </h4>
            <p className="text-[10px] sm:text-[11px] text-slate-500 truncate leading-tight">
              {destination 
                ? 'Turn-by-turn navigation active' 
                : 'Tap to set destination & get turn navigation...'}
            </p>
          </div>
        </div>

        {destination ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClearDestination?.();
            }}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition shrink-0"
            title="Clear Destination"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <div className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-[#FF5722] shrink-0">
            NAV
          </div>
        )}
      </div>
    </div>
  );
}
