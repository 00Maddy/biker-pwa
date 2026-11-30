import React from 'react';
import { Map } from 'lucide-react';

export default function BikerwalaPreCacheModal({ isOpen, destinationName = 'Destination', onSkip, onCancel }) {
  if (!isOpen) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="offline-map-title" className="fixed inset-0 z-[800] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm bg-[#0B111E] border-2 border-sky-400 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-sky-950/80 border border-sky-400 flex items-center justify-center text-sky-400">
          <Map className="w-8 h-8" />
        </div>
        <h3 id="offline-map-title" className="text-lg font-black text-white">Offline maps unavailable</h3>
        <p className="text-sm text-slate-300">
          Maps for {destinationName} cannot currently be downloaded. Map tiles and routing may require an internet connection.
        </p>
        <button type="button" onClick={onSkip} className="w-full py-4 rounded-2xl bg-[#FF5722] text-white text-xs font-black">
          Continue without offline maps
        </button>
        <button type="button" onClick={onCancel} className="w-full py-3 rounded-2xl bg-slate-800 text-slate-300 text-xs font-bold">
          Back to ride details
        </button>
      </div>
    </div>
  );
}
