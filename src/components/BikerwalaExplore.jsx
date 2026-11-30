import React, { useState } from 'react';
import { Calendar, Search } from 'lucide-react';
import ScheduledRideCard from './ScheduledRideCard';

export default function BikerwalaExplore({ rides, loading, error, onOpenSchedule }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const query = search.trim().toLocaleLowerCase();
  const filteredRides = rides.filter((ride) => {
    const matchesSearch = [ride.title, ride.meetingPoint?.name, ride.destination?.name]
      .some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(query));
    const departure = new Date(ride.departureTime).getTime();
    return matchesSearch && (filter === 'all' || (Number.isFinite(departure) && departure >= Date.now()));
  });

  return (
    <main className="bikerwala-tab-screen absolute inset-0 z-[550] bg-bikerwala-background overflow-y-auto">
      <div className="w-full max-w-md mx-auto px-4 py-5 space-y-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Explore</h1>
          <p className="text-xs text-slate-500 mt-1">Scheduled rides for your convoy, including rides saved on this device. Public discovery is not available yet.</p>
        </div>
        <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3 py-3 shadow-sm">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="sr-only">Search scheduled rides</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search rides or places"
            className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>
        <div className="flex gap-2" role="group" aria-label="Ride filter">
          {[['all', 'All rides'], ['upcoming', 'Upcoming']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`rounded-full px-4 py-2 text-xs font-bold ${filter === value ? 'bg-[#FF5722] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
              {label}
            </button>
          ))}
        </div>
        <section aria-labelledby="explore-rides-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="explore-rides-heading" className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FF5722]" />
              Scheduled rides
            </h2>
            <button type="button" onClick={onOpenSchedule} className="text-xs font-bold text-[#FF5722]">
              Manage rides
            </button>
          </div>
          {loading ? (
            <p role="status" className="text-sm text-slate-500">Loading scheduled rides...</p>
          ) : error ? (
            <p role="alert" className="text-sm text-red-600">{error}</p>
          ) : filteredRides.length ? (
            filteredRides.map((ride) => <ScheduledRideCard key={ride.id} ride={ride} onOpen={onOpenSchedule} />)
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center">
              <p className="font-bold text-sm text-slate-800">{query || filter !== 'all' ? 'No matching rides' : 'No scheduled rides yet'}</p>
              <p className="mt-1 text-xs text-slate-500">
                {query || filter !== 'all' ? 'Try another search or filter.' : 'Plan a ride with your convoy to see it here.'}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
