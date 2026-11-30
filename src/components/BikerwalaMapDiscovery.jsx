import React, { useState } from 'react';
import { Crosshair, MapPin, Search, X } from 'lucide-react';

export default function BikerwalaMapDiscovery({ rides, loading, error, onSelectRide, onRecenter }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const search = query.trim().toLocaleLowerCase();
  const matches = rides.filter((ride) => [ride.title, ride.destination?.name, ride.meetingPoint?.name]
    .some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(search)));

  return (
    <div className="absolute top-3 left-3 right-3 z-[500] max-w-md mx-auto">
      <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-lg border border-slate-200">
        <Search className="w-4 h-4 shrink-0 text-slate-500" />
        <label className="sr-only" htmlFor="map-ride-search">Search convoy rides on map</label>
        <input id="map-ride-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search convoy rides" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        {query && <button type="button" aria-label="Clear map search" onClick={() => setQuery('')}><X className="w-4 h-4 text-slate-500" /></button>}
        <button type="button" aria-label="Recenter map" onClick={onRecenter} className="rounded-full bg-orange-50 p-2 text-[#FF5722]"><Crosshair className="w-4 h-4" /></button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Map content">
        {[['all', 'All'], ['rides', 'Rides']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`rounded-full px-4 py-2 text-xs font-bold shadow-sm ${filter === value ? 'bg-[#FF5722] text-white' : 'bg-white text-slate-700'}`}>{label}{!loading && !error ? ` (${rides.length})` : ''}</button>
        ))}
        <button type="button" disabled title="Club discovery is not available" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-400 shadow-sm">Clubs unavailable</button>
        <button type="button" disabled title="Heatmap is not available" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-400 shadow-sm">Heatmap unavailable</button>
      </div>
      {search && (
        <div className="mt-2 max-h-52 overflow-y-auto rounded-2xl bg-white shadow-lg border border-slate-200">
          {loading ? <p role="status" className="p-3 text-xs text-slate-500">Loading rides...</p> : error ? (
            <p role="alert" className="p-3 text-xs text-red-600">{error}</p>
          ) : matches.length ? matches.map((ride) => (
            <button key={ride.id} type="button" onClick={() => { onSelectRide(ride); setQuery(''); }} className="w-full flex items-center gap-2 px-3 py-3 text-left text-xs text-slate-800 border-b border-slate-100 last:border-0">
              <MapPin className="w-4 h-4 shrink-0 text-[#FF5722]" />
              <span><strong className="block">{ride.title || 'Scheduled ride'}</strong><span className="text-slate-500">{ride.destination.name || 'Destination'}</span></span>
            </button>
          )) : <p className="p-3 text-xs text-slate-500">No matching convoy rides with map coordinates.</p>}
        </div>
      )}
      {!search && (
        <p role={error ? 'alert' : loading ? 'status' : undefined} className={`mt-2 w-fit rounded-lg bg-white/95 px-2 py-1 text-[10px] shadow-sm ${error ? 'text-red-600' : 'text-slate-600'}`}>
          {error || (loading ? 'Loading scheduled rides...' : 'Map shows scheduled convoy rides with coordinates.')}
        </p>
      )}
    </div>
  );
}
