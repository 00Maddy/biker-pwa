import React, { useState, useRef } from 'react';
import { X, Upload, ExternalLink, RefreshCw, MapPin, Check } from 'lucide-react';
import { parseGPX } from '../utils/gpxParser';

export default function RoutePlannerModal({ isOpen, onClose, onApplyRoute }) {
  const [plannerService, setPlannerService] = useState('brouter'); // 'brouter' or 'gpxstudio'
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const currentUrl =
    plannerService === 'brouter'
      ? 'https://brouter.de/brouter-web/'
      : 'https://gpx.studio/';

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
            onApplyRoute(parsed);
            onClose();
          } else {
            alert('No valid GPS track coordinates found in GPX file.');
          }
        }
      } catch (err) {
        console.error('GPX parse error:', err);
        alert('Failed to parse GPX file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-black/90 backdrop-blur-md flex flex-col animate-in fade-in">
      {/* Top Header Bar */}
      <div className="bg-[#161F30] border-b border-white/10 px-4 py-3 flex items-center justify-between text-white z-10 select-none">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-tactical/20 border border-tactical/50 flex items-center justify-center text-tactical">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black tracking-wide flex items-center gap-2">
              <span>IN-APP ROUTE PLANNER</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-tactical text-black font-extrabold uppercase">
                {plannerService === 'brouter' ? 'BRouter' : 'GPX.studio'}
              </span>
            </h3>
            <p className="text-[11px] text-gray-400 hidden xs:block">
              Click map to route &bull; Click "Export" inside frame &bull; Then tap "Apply GPX to Squad"
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Engine Switcher */}
          <div className="hidden sm:flex rounded-xl bg-[#0B0F19] p-1 border border-white/10 text-[11px] font-bold">
            <button
              onClick={() => {
                setIsLoading(true);
                setPlannerService('brouter');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                plannerService === 'brouter' ? 'bg-tactical text-black' : 'text-gray-400'
              }`}
            >
              BRouter
            </button>
            <button
              onClick={() => {
                setIsLoading(true);
                setPlannerService('gpxstudio');
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                plannerService === 'gpxstudio' ? 'bg-tactical text-black' : 'text-gray-400'
              }`}
            >
              GPX.studio
            </button>
          </div>

          {/* Quick Apply Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".gpx,application/gpx+xml"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-[#00E676] active:bg-[#00c864] text-black font-extrabold text-xs flex items-center gap-1.5 shadow-md btn-tactical"
            title="Import the GPX you just downloaded"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">APPLY GPX TO SQUAD</span>
            <span className="xs:hidden">APPLY</span>
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 active:bg-white/15 text-gray-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Embedded Planner Iframe */}
      <div className="relative flex-1 w-full h-full bg-[#0B0F19] overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F19] text-gray-400 z-0">
            <RefreshCw className="w-8 h-8 text-tactical animate-spin mb-3" />
            <p className="text-sm font-semibold">Loading interactive route planner...</p>
          </div>
        )}

        <iframe
          src={currentUrl}
          title="In-App Biker Route Planner"
          className="w-full h-full border-none relative z-10"
          sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-popups"
          onLoad={() => setIsLoading(false)}
        />
      </div>

      {/* Bottom Sticky Hint Bar */}
      <div className="bg-[#161F30] border-t border-white/10 px-4 py-2 flex items-center justify-between text-xs text-gray-300">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse" />
          <span className="text-[11px]">
            <strong>Tip:</strong> Select <em>Bicycle</em> or <em>Car/Motorcycle</em> mode, click the road to route, tap <strong>Export</strong>, and hit <strong>"Apply GPX"</strong> above.
          </span>
        </div>
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-tactical flex items-center gap-1 text-[11px] font-bold hover:underline ml-2"
        >
          <span>Open Fullscreen</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
