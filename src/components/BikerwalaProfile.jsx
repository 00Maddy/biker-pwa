import React from 'react';
import { Bike, Calendar, ChevronRight, LogOut, MapPin, Pencil, Settings, Trophy, User } from 'lucide-react';

export default function BikerwalaProfile({ profile, session, completedRides, historyLoading, historyError, onEdit, onSettings, onGarage, onRides, onSignOut }) {
  const name = profile.name || session.displayName || 'Rider';
  const avatar = profile.avatar || session.photoURL;
  const distances = completedRides
    .filter((ride) => ride.distanceKm != null && ride.distanceKm !== '')
    .map((ride) => Number(ride.distanceKm))
    .filter((distance) => Number.isFinite(distance) && distance >= 0);
  const completeDistance = distances.length === completedRides.length;
  const totalDistance = distances.reduce((total, distance) => total + distance, 0);
  const actions = [
    { label: 'My Garage', icon: Bike, onClick: onGarage },
    { label: 'My Rides', icon: Calendar, onClick: onRides },
    { label: 'Edit Profile', icon: Pencil, onClick: onEdit },
    { label: 'Settings', icon: Settings, onClick: onSettings }
  ];

  return (
    <main className="bikerwala-tab-screen absolute inset-0 z-[550] bg-bikerwala-background overflow-y-auto">
      <div className="w-full max-w-md mx-auto px-4 py-5 space-y-4">
        <h1 className="text-2xl font-black text-slate-900">Profile</h1>
        <section className="rounded-3xl bg-white border border-slate-200 p-5 text-center shadow-sm">
          <div className="w-20 h-20 rounded-full bg-orange-100 mx-auto flex items-center justify-center overflow-hidden text-[#FF5722]">
            {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-10 h-10" />}
          </div>
          <h2 className="mt-3 text-lg font-black text-slate-900">{name}</h2>
          {session.email && <p className="text-xs text-slate-500 mt-1">{session.email}</p>}
          {session.isGuest && <p className="text-xs text-slate-500 mt-1">Guest rider</p>}
          <p className="mt-2 text-xs text-slate-500 flex flex-wrap items-center justify-center gap-1">
            {profile.city && <><MapPin className="w-3 h-3" />{profile.city}<span>·</span></>}
            {[profile.bikeCategory, profile.experienceLevel].filter(Boolean).join(' · ')}
          </p>
        </section>
        <section aria-label="Riding statistics" className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          {historyLoading ? (
            <p role="status" className="text-xs text-slate-500">Loading riding statistics...</p>
          ) : historyError ? (
            <p role="alert" className="text-xs text-red-600">{historyError}</p>
          ) : (
            <>
              <div className="grid grid-cols-4 divide-x divide-slate-200 text-center">
                {[
                  [completedRides.length, 'Rides'],
                  [completeDistance ? totalDistance.toFixed(1) : '—', 'Km'],
                  ['—', 'Connections'],
                  ['—', 'Rating']
                ].map(([value, label]) => (
                  <div key={label} className="min-w-0 px-1">
                    <p className="text-lg font-black text-slate-900">{value}</p>
                    <p className="text-[10px] text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-[10px] text-slate-500">
                Completed rides on this device only. {completeDistance ? 'Connections and ratings are unavailable.' : 'Some distances, connections and ratings are unavailable.'}
              </p>
            </>
          )}
        </section>
        <section className="rounded-2xl bg-white border border-slate-200 p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Trophy className="w-4 h-4 text-amber-500" /> Badges</h2>
          <p className="mt-2 text-xs text-slate-500">Achievements are not available yet.</p>
        </section>
        <section aria-label="Rider preferences" className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {actions.map(({ label, icon: Icon, onClick }) => (
            <button key={label} type="button" onClick={onClick} className="w-full px-4 py-4 flex items-center gap-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Icon className="w-4 h-4 text-[#FF5722]" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          ))}
        </section>
        <button type="button" onClick={onSignOut} className="w-full rounded-2xl border border-red-200 bg-white px-4 py-4 flex items-center gap-3 text-sm font-semibold text-red-600">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </main>
  );
}
