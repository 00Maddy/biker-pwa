import React, { useState } from 'react';
import {
  Navigation,
  MapPin,
  Fuel,
  Coffee,
  Mountain,
  Compass,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function DestinationModal({
  isOpen,
  onClose,
  myLocation,
  onStartNavigation,
  onPickOnMap
}) {
  const [destName, setDestName] = useState('');
  const [customLat, setCustomLat] = useState('');
  const [customLng, setCustomLng] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  // Preset destination offsets from current rider location
  const handleSelectPreset = (title, latOffset, lngOffset) => {
    if (!myLocation?.lat) {
      setError('Waiting for current GPS location...');
      return;
    }
    const targetLat = myLocation.lat + latOffset;
    const targetLng = myLocation.lng + lngOffset;
    handleStartRoute(targetLat, targetLng, title);
  };

  const handleStartRoute = async (lat, lng, title = 'Destination') => {
    if (!myLocation?.lat || !myLocation?.lng) {
      setError('Cannot route: current GPS location unknown.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onStartNavigation(lat, lng, title);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to calculate route. Check network or destination.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lng = parseFloat(customLng);
    if (isNaN(lat) || isNaN(lng)) {
      setError('Please enter valid numeric latitude and longitude.');
      return;
    }
    handleStartRoute(lat, lng, destName.trim() || 'Custom Waypoint');
  };

  const openInGoogleMaps = () => {
    const lat = customLat || (myLocation?.lat ? myLocation.lat + 0.05 : 12.9716);
    const lng = customLng || (myLocation?.lng ? myLocation.lng + 0.05 : 77.5946);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-[3600] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-sm glass-panel rounded-3xl p-6 shadow-2xl border border-white/10 text-white animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full glass-button text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Navigation className="w-6 h-6 text-black stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-wide">Set Destination</h2>
            <p className="text-xs text-gray-400">Auto Re-Routing & Live Turn Directions</p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center gap-2 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Highway Pit-Stop Presets */}
        <div className="mb-5">
          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 block mb-2">
            Quick Highway Pit-Stops
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleSelectPreset('Fuel Station (5km)', 0.045, 0.035)}
              className="p-3 rounded-2xl bg-black/40 hover:bg-white/10 border border-white/10 flex items-center gap-2.5 text-left transition-all cursor-pointer"
            >
              <Fuel className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-black text-white">Fuel Bunk</div>
                <div className="text-[10px] text-gray-400">~5 km ahead</div>
              </div>
            </button>

            <button
              onClick={() => handleSelectPreset('Chai / Cafe (3km)', 0.025, 0.02)}
              className="p-3 rounded-2xl bg-black/40 hover:bg-white/10 border border-white/10 flex items-center gap-2.5 text-left transition-all cursor-pointer"
            >
              <Coffee className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-black text-white">Chai Dhaba</div>
                <div className="text-[10px] text-gray-400">~3 km ahead</div>
              </div>
            </button>

            <button
              onClick={() => handleSelectPreset('Scenic Viewpoint (12km)', 0.08, 0.09)}
              className="p-3 rounded-2xl bg-black/40 hover:bg-white/10 border border-white/10 flex items-center gap-2.5 text-left transition-all cursor-pointer"
            >
              <Mountain className="w-5 h-5 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-black text-white">Viewpoint</div>
                <div className="text-[10px] text-gray-400">~12 km ahead</div>
              </div>
            </button>

            <button
              onClick={() => {
                onClose();
                onPickOnMap?.();
              }}
              className="p-3 rounded-2xl bg-black/40 hover:bg-white/10 border border-amber-500/30 flex items-center gap-2.5 text-left transition-all cursor-pointer"
            >
              <MapPin className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <div className="text-xs font-black text-white">Tap on Map</div>
                <div className="text-[10px] text-amber-300">Choose location</div>
              </div>
            </button>
          </div>
        </div>

        {/* Custom Coordinates Input */}
        <form onSubmit={handleCustomSubmit} className="space-y-3 mb-4">
          <div className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            Or Custom Coordinates
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="any"
              placeholder="Latitude"
              value={customLat}
              onChange={(e) => setCustomLat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude"
              value={customLng}
              onChange={(e) => setCustomLng(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !customLat || !customLng}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 text-black font-extrabold text-xs shadow-lg transition-all cursor-pointer"
          >
            {loading ? 'Calculating Route...' : 'Start In-App Navigation'}
          </button>
        </form>

        {/* 1-Tap Launch in Google Maps */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <div className="text-[11px] text-gray-400">Prefer Google Maps app?</div>
          <button
            type="button"
            onClick={openInGoogleMaps}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/40 text-blue-300 text-xs font-bold transition-all cursor-pointer"
          >
            <span>Open Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
