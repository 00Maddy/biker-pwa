import React, { useState } from 'react';
import { 
  Camera, Download, Share2, Home, ArrowRight, 
  MapPin, Clock, Gauge, TrendingUp, X, Check
} from 'lucide-react';

export default function CruizrRideCompleteModal({
  isOpen,
  destinationName = 'Destination',
  rideStats,
  onClose
}) {
  const [showBgDialog, setShowBgDialog] = useState(false);
  const [selectedBg, setSelectedBg] = useState(null);

  if (!isOpen) return null;

  const distance = rideStats?.distanceKm || '14.2';
  const duration = rideStats?.durationStr || '00:24:18';
  const topSpeed = rideStats?.topSpeedKmh || '94';
  const elevation = rideStats?.elevationM || '120';
  const todayStr = new Date().toLocaleDateString('en-US');

  const handleShareInstagram = () => {
    setShowBgDialog(true);
  };

  return (
    <div className="fixed inset-0 z-[900] bg-[#0A0D14] flex flex-col items-center justify-between p-4 font-sans select-none animate-in fade-in duration-200 overflow-y-auto">
      {/* 1. Header with Checkered Flag */}
      <div className="text-center pt-4 pb-2">
        <span className="text-3xl">🏁</span>
        <h1 className="text-2xl font-black text-white tracking-wider mt-1 uppercase">
          RIDE COMPLETE!
        </h1>
        <p className="text-xs font-semibold text-slate-400 mt-0.5">
          Cruise to {destinationName}
        </p>
      </div>

      {/* 2. Visual Ride Summary Card Matching Screenshot 14.45.23 & 14.45.22 (1) */}
      <div className="w-full max-w-sm bg-gradient-to-b from-[#161D2F] to-[#0E1320] border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden my-auto space-y-5">
        {/* Subtle Map Track Watermark Background */}
        <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full stroke-orange-500 fill-none stroke-[3]">
            <path d="M 10 90 Q 40 40 50 60 T 90 10" />
          </svg>
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-center gap-2">
          <div className="h-px bg-slate-700 flex-1" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            RIDE SUMMARY
          </span>
          <div className="h-px bg-slate-700 flex-1" />
        </div>

        {/* 3 Telemetry Columns */}
        <div className="grid grid-cols-3 text-center gap-2 relative z-10">
          <div>
            <Gauge className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <p className="text-xl font-black text-white">{distance}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Distance (km)</p>
          </div>

          <div>
            <Clock className="w-4 h-4 text-[#FF5722] mx-auto mb-1" />
            <p className="text-xl font-black text-white">{duration}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Time</p>
          </div>

          <div>
            <TrendingUp className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-xl font-black text-white">{topSpeed}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Top Speed (km/h)</p>
          </div>
        </div>

        {/* Elevation & Date Footer */}
        <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs text-slate-400 relative z-10">
          <span className="flex items-center gap-1 font-semibold">
            📈 Elevation Gain • {elevation} m
          </span>
          <span className="text-[11px] font-bold text-slate-500">
            {todayStr}
          </span>
        </div>

        {/* CRUIZR Watermark */}
        <div className="flex items-center gap-2 pt-1 relative z-10">
          <div className="w-6 h-6 rounded-lg bg-[#FF5722] flex items-center justify-center text-white text-xs font-black">
            C
          </div>
          <span className="text-xs font-black tracking-widest text-white">CRUIZR</span>
        </div>
      </div>

      {/* 3. Action Buttons Matching Screenshot 14.45.23 */}
      <div className="w-full max-w-sm space-y-3 pb-4">
        {/* Purple/Blue Gradient Button: CREATE SHAREABLE POST */}
        <button
          onClick={handleShareInstagram}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:opacity-95 text-white text-xs font-black shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition active:scale-98 tracking-wider uppercase"
        >
          <Camera className="w-4 h-4" />
          <span>CREATE SHAREABLE POST</span>
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>

        {/* Dark Button: Go to Dashboard */}
        <button
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-98"
        >
          <Home className="w-4 h-4" />
          <span>Go to Dashboard 🏠</span>
        </button>
      </div>

      {/* 4. Choose Background Dialog Matching Screenshot 14.45.22 (1) */}
      {showBgDialog && (
        <div className="fixed inset-0 z-[950] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-slate-900">
            <h3 className="text-base font-black text-slate-900 leading-tight">
              Choose a Background
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pick a photo to feature behind your ride stats for Instagram or WhatsApp Story.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2 text-xs font-black text-emerald-700">
              <button
                type="button"
                onClick={() => {
                  setShowBgDialog(false);
                  alert('Camera accessed: Snapshot ready for Instagram Story.');
                }}
                className="hover:underline"
              >
                CAMERA
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowBgDialog(false);
                  alert('Gallery opened: Background photo selected.');
                }}
                className="hover:underline"
              >
                GALLERY
              </button>

              <button
                type="button"
                onClick={() => setShowBgDialog(false)}
                className="hover:underline text-slate-500"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}