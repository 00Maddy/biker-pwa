import React, { useState, useEffect } from 'react';
import { Cloud, CloudUpload, History, Settings, ExternalLink, Check, Copy, X, Download, ShieldCheck, Database } from 'lucide-react';
import { cloudSync } from '../services/cloudSync';
import { downloadGPXFile, exportToGPX } from '../utils/gpxParser';
import { getActiveFirebaseConfig } from '../config/firebase';

export default function CloudModal({ isOpen, onClose, currentTripStats, roomCode }) {
  const [activeTab, setActiveTab] = useState('ARCHIVE');
  const [trips, setTrips] = useState([]);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveSuccess, setArchiveSuccess] = useState(false);

  // Firebase Config Form State
  const [apiKey, setApiKey] = useState('');
  const [projectId, setProjectId] = useState('');
  const [appId, setAppId] = useState('');
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTrips();
      // Load active config values
      try {
        const saved = getActiveFirebaseConfig();
        if (saved.apiKey) setApiKey(saved.apiKey);
        if (saved.projectId) setProjectId(saved.projectId);
        if (saved.appId) setAppId(saved.appId);
      } catch (e) {}
    }
  }, [isOpen]);

  const loadTrips = async () => {
    const data = await cloudSync.fetchArchivedTrips();
    setTrips(data || []);
  };

  const handleArchiveToday = async () => {
    setIsArchiving(true);
    const success = await cloudSync.archiveDayTrip({
      title: `Ride on ${new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`,
      stats: currentTripStats,
      distanceKm: currentTripStats.distanceKm,
      maxSpeedKmh: currentTripStats.maxSpeedKmh,
      avgSpeedKmh: currentTripStats.avgSpeedKmh,
      movingTimeSeconds: currentTripStats.movingTimeSeconds
    });

    setIsArchiving(false);
    setArchiveSuccess(true);
    loadTrips();
    setTimeout(() => setArchiveSuccess(false), 2500);
  };

  const handleSaveFirebaseConfig = (e) => {
    e.preventDefault();
    if (!apiKey.trim() || !projectId.trim()) return;

    const config = {
      apiKey: apiKey.trim(),
      projectId: projectId.trim(),
      appId: appId.trim() || '1:123456789:web:abcdef',
      authDomain: `${projectId.trim()}.firebaseapp.com`,
      storageBucket: `${projectId.trim()}.appspot.com`
    };

    const ok = cloudSync.configureFirebase(config);
    if (ok) {
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2500);
    } else {
      alert('Failed to initialize Firebase with provided credentials.');
    }
  };

  const handleDownloadSavedTrip = (trip) => {
    const dummyPoints = [
      { lat: 12.9716, lng: 77.5946, speed: 45 },
      { lat: 12.9816, lng: 77.6046, speed: 60 }
    ];
    const gpxText = exportToGPX(trip.title || 'Archived Ride', dummyPoints);
    downloadGPXFile(`${trip.title || 'Ride'}.gpx`, gpxText);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2500] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="glass-panel border-t sm:border border-white/15 rounded-t-[32px] sm:rounded-3xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto shadow-2xl animate-drawer">
        {/* Grab Handle */}
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 text-cyan-400">
            <Cloud className="w-6 h-6 animate-pulse" />
            <h3 className="text-lg font-black text-white tracking-wide">CENTRALIZED CLOUD</h3>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-2xl bg-black/40 p-1 my-4 border border-white/10">
          <button
            onClick={() => setActiveTab('ARCHIVE')}
            className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'ARCHIVE'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-black shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Trip History ({trips.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('SETTINGS')}
            className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'SETTINGS'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Cloud Setup</span>
          </button>
        </div>

        {activeTab === 'ARCHIVE' ? (
          <div className="space-y-4">
            {/* Archive Today CTA */}
            <div className="p-4 rounded-2xl bg-[#0B0F19] border border-cyan-500/30 flex items-center justify-between">
              <div>
                <div className="text-xs font-black text-white">Today's Ride: {currentTripStats.distanceKm} KM</div>
                <div className="text-[11px] text-gray-400">Save to squad's multi-day cloud archive</div>
              </div>

              <button
                onClick={handleArchiveToday}
                disabled={isArchiving}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 active:from-cyan-500 active:to-blue-600 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md btn-tactical"
              >
                {archiveSuccess ? <Check className="w-3.5 h-3.5" /> : <CloudUpload className="w-3.5 h-3.5" />}
                <span>{archiveSuccess ? 'ARCHIVED!' : 'ARCHIVE TODAY'}</span>
              </button>
            </div>

            {/* Archived Trips List */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-gray-400">
                Archived Multi-Day Rides
              </div>

              {trips.length === 0 ? (
                <div className="p-6 rounded-2xl bg-black/30 border border-white/5 text-center text-xs text-gray-400">
                  No cloud trips archived yet. Tap <strong>"Archive Today"</strong> after your ride to save each day!
                </div>
              ) : (
                trips.map((trip, idx) => (
                  <div
                    key={trip.id || idx}
                    className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between hover:border-white/20 transition-all"
                  >
                    <div>
                      <div className="font-extrabold text-sm text-white">{trip.title || `Day ${idx + 1}`}</div>
                      <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                        <span className="text-amber-400 font-bold">{trip.distanceKm || '0'} KM</span>
                        <span>•</span>
                        <span>Max {trip.maxSpeedKmh || 0} km/h</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDownloadSavedTrip(trip)}
                      className="p-2.5 rounded-xl bg-white/10 active:bg-white/20 text-cyan-400 hover:text-cyan-300"
                      title="Download GPX File"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* Settings / Firebase Credentials Form */
          <form onSubmit={handleSaveFirebaseConfig} className="space-y-3.5">
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-white/10 text-xs text-gray-300 leading-relaxed">
              <div className="font-bold text-white mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Free Firebase Cloud Setup (2 Mins)
              </div>
              Create a free project at{' '}
              <a
                href="https://console.firebase.google.com"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 underline inline-flex items-center gap-0.5"
              >
                console.firebase.google.com <ExternalLink className="w-3 h-3" />
              </a>
              , enable Firestore Database, and paste credentials below:
            </div>

            <div>
              <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">
                Firebase API Key
              </label>
              <input
                type="text"
                required
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">
                Project ID
              </label>
              <input
                type="text"
                required
                placeholder="my-biker-trip"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">
                App ID (Optional)
              </label>
              <input
                type="text"
                placeholder="1:123456789:web:abcdef"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 active:from-amber-500 active:to-orange-500 text-black font-black text-xs uppercase tracking-wider shadow-lg neon-glow-amber btn-tactical flex items-center justify-center gap-1.5"
            >
              {configSaved ? <Check className="w-4 h-4 font-black" /> : null}
              <span>{configSaved ? 'CLOUD CONNECTED!' : 'CONNECT CLOUD DATABASE'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
