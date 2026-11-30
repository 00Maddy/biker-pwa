import React from 'react';
import { ArrowRight, Bike, MapPin, Mic, Shield } from 'lucide-react';

export default function BikerwalaOnboarding({ onContinue }) {
  return (
    <main className="min-h-[100dvh] bg-[#1c1e22] text-white flex flex-col items-center px-6 py-8 text-center">
      <div className="w-full max-w-md flex justify-end">
        <button type="button" onClick={onContinue} className="rounded-full bg-black/30 px-4 py-2 text-sm font-bold">
          Skip
        </button>
      </div>
      <div className="flex-1 w-full max-w-md flex flex-col items-center justify-center">
        <div className="w-40 h-40 rounded-full bg-gradient-to-br from-orange-500/30 to-sky-500/20 border border-orange-400/40 flex items-center justify-center shadow-2xl">
          <Bike className="w-20 h-20 text-orange-400" strokeWidth={1.5} />
        </div>
        <p className="mt-10 text-orange-400 font-black tracking-[0.3em] uppercase">Bikerwala</p>
        <h1 className="mt-4 text-3xl sm:text-4xl font-black uppercase leading-tight">
          <span className="text-orange-500">Ride together.</span><br />Stay connected.
        </h1>
        <p className="mt-4 max-w-xs text-sm text-slate-400">
          Plan your ride, find your convoy and stay connected on the road.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-slate-200">
          <span className="rounded-full bg-white/10 px-3 py-1.5 flex items-center gap-1"><MapPin className="w-3 h-3" /> Live map</span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 flex items-center gap-1"><Mic className="w-3 h-3" /> Intercom</span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 flex items-center gap-1"><Shield className="w-3 h-3" /> Rider profile</span>
        </div>
      </div>
      <button type="button" onClick={onContinue} className="w-full max-w-md rounded-full bg-[#FF5722] px-5 py-4 font-bold flex items-center justify-center gap-2">
        Get started <ArrowRight className="w-4 h-4" />
      </button>
    </main>
  );
}
