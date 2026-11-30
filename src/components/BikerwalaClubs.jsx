import React, { useState } from 'react';
import { Users } from 'lucide-react';

export default function BikerwalaClubs({ onOpenConvoy }) {
  const [tab, setTab] = useState('explore');

  return (
    <main className="bikerwala-tab-screen absolute inset-0 z-[550] bg-bikerwala-background overflow-y-auto">
      <div className="w-full max-w-md mx-auto px-4 py-5 space-y-5">
        <h1 className="text-2xl font-black text-slate-900">Clubs</h1>
        <div className="flex rounded-2xl bg-slate-200 p-1" role="group" aria-label="Club view">
          {[['explore', 'Explore'], ['joined', 'Joined']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className={`flex-1 rounded-xl py-2 text-sm font-bold ${tab === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
              {label}
            </button>
          ))}
        </div>
        <section className="rounded-3xl bg-white border border-slate-200 p-6 text-center">
          <Users className="w-8 h-8 text-[#FF5722] mx-auto" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">{tab === 'explore' ? 'Club discovery unavailable' : 'Joined clubs unavailable'}</h2>
          <p className="mt-1 text-xs text-slate-500">The club directory is not available yet. You can still create or join a convoy using a code.</p>
          <button type="button" onClick={onOpenConvoy} className="mt-4 rounded-full bg-[#FF5722] px-5 py-2.5 text-xs font-bold text-white">Open convoy</button>
        </section>
      </div>
    </main>
  );
}
