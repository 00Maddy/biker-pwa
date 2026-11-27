import React, { useRef } from 'react';
import { X, Download, Upload, Compass, Clock, Zap, MapPin, CloudRain, RotateCcw } from 'lucide-react';
import { parseGPX, generateSampleRoute } from '../utils/gpxParser';

export default function TripStatsModal({
  isOpen,
  onClose,
  stats,
  weather,
  onExportGPX,
  onLoadGPXRoute,
  onOpenRoutePlanner,
  onResetStats,
  myLocation
}) {
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Format seconds to HH:MM:SS
  const formatTime = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m ${s}s`;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        if (typeof text === 'string') {
          const parsed = parseGPX(text);
          if (parsed.trackPoints.length > 0) {
            onLoadGPXRoute(parsed);
            onClose();
          } else {
            alert('No valid GPS track points found in GPX file.');
          }
        }
      } catch (err) {
        console.error('GPX parse error:', err);
        alert('Failed to parse GPX file.');
      }
    };
    reader.readAsText(file);
  };

  const handleLoadDemoRoute = () => {
    const lat = myLocation?.lat || 12.9716;
    const lng = myLocation?.lng || 77.5946;
    const sample = generateSampleRoute(lat, lng);
    onLoadGPXRoute(sample);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2500] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="glass-panel border-t sm:border border-white/15 rounded-t-[32px] sm:rounded-3xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto shadow-2xl animate-drawer">
        {/* Grab Handle */}
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-amber-400" />
            <h3 className="text-lg font-black text-white tracking-wide">DAY RIDE & GPX ROUTE</h3>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Weather Forecast Bar */}
        {weather && (
          <div className="my-4 p-3.5 rounded-2xl bg-gradient-to-r from-blue-900/40 to-slate-900/60 border border-blue-500/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{weather.icon}</span>
              <div>
                <div className="text-xs font-bold text-white">{weather.condition}</div>
                <div className="text-[11px] text-blue-300">
                  Wind: {weather.windKmh} km/h • Rain Chance: {weather.rainChance}%
                </div>
              </div>
            </div>
            <div className="text-xl font-black text-white font-mono">{weather.tempC}°C</div>
          </div>
        )}

        {/* Telemetry Stats Grid */}
        <div className="grid grid-cols-2 gap-3 my-4">
          <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-white/10">
            <div className="text-[10px] text-gray-400 uppercase font-bold flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-tactical" /> Distance Covered
            </div>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {stats.distanceKm} <span className="text-xs text-tactical">KM</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-white/10">
            <div className="text-[10px] text-gray-400 uppercase font-bold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-dangerred" /> Top Speed
            </div>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {stats.maxSpeedKmh} <span className="text-xs text-gray-400">KM/H</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-white/10">
            <div className="text-[10px] text-gray-400 uppercase font-bold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-sky-400" /> Avg Speed
            </div>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {stats.avgSpeedKmh} <span className="text-xs text-gray-400">KM/H</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#0B0F19] border border-white/10">
            <div className="text-[10px] text-gray-400 uppercase font-bold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-safegreen" /> Moving Time
            </div>
            <div className="text-lg font-black font-mono text-white mt-1">
              {formatTime(stats.movingTimeSeconds)}
            </div>
          </div>
        </div>

        {/* GPX Actions */}
        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Route & Track Management</div>

          {/* Launch In-App Interactive Route Planner (Iframe) */}
          <button
            onClick={() => {
              onClose();
              onOpenRoutePlanner();
            }}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 active:from-amber-600 active:to-amber-700 text-black font-black text-xs uppercase flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 btn-tactical"
          >
            <Compass className="w-4 h-4" />
            <span>🗺️ OPEN IN-APP ROUTE PLANNER (INTERACTIVE MAP)</span>
          </button>

          {/* Export Day GPX */}
          <button
            onClick={onExportGPX}
            className="w-full py-3 px-4 rounded-xl bg-tactical text-black font-black text-xs uppercase flex items-center justify-center gap-2 btn-tactical shadow-md"
          >
            <Download className="w-4 h-4" />
            <span>EXPORT & SAVE DAY GPX TRACK</span>
          </button>

          {/* Import GPX File */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".gpx,application/gpx+xml"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3 px-4 rounded-xl bg-[#1E293B] active:bg-[#334155] border border-white/20 text-white font-bold text-xs uppercase flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4 text-neonblue" />
            <span>LOAD GPX ROUTE FILE (OFFLINE TRACK)</span>
          </button>

          {/* Load Sample Scenic Route for testing */}
          <button
            onClick={handleLoadDemoRoute}
            className="w-full py-2.5 px-4 rounded-xl bg-white/5 active:bg-white/10 border border-white/10 text-amber-300 font-semibold text-xs flex items-center justify-center gap-2"
          >
            <span>Load Demo Mountain Pass Loop</span>
          </button>

          {/* Reset Trip */}
          <button
            onClick={onResetStats}
            className="w-full py-2 text-center text-xs text-gray-400 active:text-white flex items-center justify-center gap-1 pt-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Trip Odometer
          </button>
        </div>
      </div>
    </div>
  );
}
