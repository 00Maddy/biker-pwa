import React from 'react';
import { Sun, Wind, CloudRain, Battery, Search, X, Bell } from 'lucide-react';

export default function BikerwalaHeaderHUD({
  weather,
  myBattery,
  hasGpsFix,
  destination,
  onOpenDestinationModal,
  onClearDestination,
  onOpenWeatherModal,
  onOpenNotifications
}) {
  const hasWeather = weather != null && weather.tempC != null;
  const temp = hasWeather ? Math.round(weather.tempC) : null;
  const condition = hasWeather ? weather.condition : 'Weather unavailable';
  const wind = hasWeather && weather.windKmh != null ? Math.round(weather.windKmh) : null;
  const rain = hasWeather && weather.rainChance != null ? Math.round(weather.rainChance) : null;
  const batteryPct = myBattery;

  return (
    <div className="absolute top-2 left-0 right-0 z-[500] px-3 flex flex-col items-center gap-2 pointer-events-none">
      <div className="w-full max-w-md flex items-center justify-center gap-2">
        <button type="button" onClick={onOpenWeatherModal} className="pointer-events-auto min-w-0 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200/90 shadow-md flex items-center gap-1.5 sm:gap-3 text-[10px] sm:text-xs font-medium text-slate-700">
          <span className="flex items-center gap-1 text-slate-800 min-w-0">
            <Sun className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
            {temp != null ? (
              <span className="font-bold">{temp}°C</span>
            ) : (
              <span className="text-slate-600 font-semibold truncate">{condition}</span>
            )}
          </span>
          {wind != null && (
            <>
              <span className="text-slate-300">|</span>
              <span className="flex items-center gap-1 text-teal-600 whitespace-nowrap">
                <Wind className="w-3.5 h-3.5 shrink-0" /> {wind} km/h
              </span>
            </>
          )}
          {rain != null && (
            <span className="hidden sm:flex items-center gap-1 text-sky-600 whitespace-nowrap">
              <CloudRain className="w-3.5 h-3.5 shrink-0" /> {rain}%
            </span>
          )}
          <span className="text-slate-300">|</span>
          <span className={`flex items-center gap-1 font-bold whitespace-nowrap ${hasGpsFix ? 'text-emerald-600' : 'text-slate-500'}`}>
            <span className={`w-2 h-2 rounded-full ${hasGpsFix ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {hasGpsFix ? 'GPS' : 'No GPS'}
          </span>
          {batteryPct != null && (
            <>
              <span className="text-slate-300">|</span>
              <span className="flex items-center gap-1 font-mono font-bold text-amber-600 whitespace-nowrap">
                <Battery className={`w-3.5 h-3.5 ${batteryPct < 20 ? 'text-red-500' : 'text-amber-500'}`} /> {batteryPct}%
              </span>
            </>
          )}
        </button>
        <button type="button" aria-label="Notifications" onClick={onOpenNotifications} className="pointer-events-auto shrink-0 rounded-full bg-white border border-slate-200 p-2 text-slate-700 shadow-md">
          <Bell className="w-4 h-4" />
        </button>
      </div>

      {/* Bikerwala Floating 'Where to?' Search Capsule */}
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
