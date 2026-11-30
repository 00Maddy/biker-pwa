import React, { useState } from 'react';
import { ArrowLeft, Flag } from 'lucide-react';
import ScheduledRideCard from './ScheduledRideCard';

export default function BikerwalaMyRides({ scheduledRides, completedRides, loading, error, onBack, onOpenSchedule }) {
  const [filter, setFilter] = useState('all');
  const upcoming = scheduledRides.filter((ride) => {
    const departure = new Date(ride.departureTime).getTime();
    return Number.isFinite(departure) && departure >= Date.now();
  });
  const showScheduled = filter !== 'completed';
  const showCompleted = filter !== 'upcoming';
  const visibleScheduled = filter === 'upcoming' ? upcoming : scheduledRides;
  const isEmpty = (!showScheduled || visibleScheduled.length === 0) && (!showCompleted || completedRides.length === 0);

  return (
    <main className="fixed inset-0 z-[700] bg-[#F4F6F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3">
        <button type="button" aria-label="Back to profile" onClick={onBack} className="rounded-full bg-slate-100 p-2 text-slate-700"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-black text-slate-900">My Rides</h1>
      </header>
      <div className="flex-1 overflow-y-auto w-full max-w-md mx-auto px-4 py-4 space-y-4">
        <p className="text-xs text-slate-500">Scheduled rides are from your convoy. Completed rides are saved on this device for this account.</p>
        <div className="flex gap-2 overflow-x-auto" role="group" aria-label="My rides filter">
          {[['all', 'All'], ['upcoming', 'Upcoming'], ['completed', 'Completed']].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} className={`rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap ${filter === value ? 'bg-[#FF5722] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{label}</button>
          ))}
        </div>
        <button type="button" onClick={onOpenSchedule} className="text-xs font-bold text-[#FF5722]">Manage scheduled rides</button>
        {loading ? <p role="status" className="text-sm text-slate-500">Loading rides...</p> : error ? (
          <p role="alert" className="text-sm text-red-600">{error}</p>
        ) : isEmpty ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-sm text-slate-500">No rides in this view yet.</div>
        ) : (
          <div className="space-y-3">
            {showScheduled && visibleScheduled.map((ride) => <ScheduledRideCard key={ride.id} ride={ride} onOpen={onOpenSchedule} />)}
            {showCompleted && completedRides.map((ride) => (
              <article key={ride.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <p className="text-[10px] font-semibold text-[#FF5722] flex items-center gap-1"><Flag className="w-3 h-3" /> Completed {new Date(ride.completedAt).toLocaleDateString()}</p>
                <h2 className="mt-1 text-xs font-bold text-slate-900">{ride.destinationName}</h2>
                <p className="mt-1 text-[11px] text-slate-600">{ride.distanceKm != null ? `${ride.distanceKm} km` : 'Distance unavailable'} · {ride.durationStr}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
