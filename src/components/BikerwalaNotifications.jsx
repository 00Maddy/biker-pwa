import React from 'react';
import { ArrowLeft, BellOff } from 'lucide-react';

export default function BikerwalaNotifications({ onClose }) {
  return (
    <main className="fixed inset-0 z-[700] bg-[#F4F6F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3">
        <button type="button" aria-label="Back from notifications" onClick={onClose} className="rounded-full bg-slate-100 p-2 text-slate-700"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-black text-slate-900">Notifications</h1>
      </header>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <BellOff className="w-10 h-10 text-slate-400" />
        <h2 className="mt-4 font-bold text-slate-800">Notifications unavailable</h2>
        <p className="mt-1 text-sm text-slate-500">There is no notification feed connected yet.</p>
      </div>
    </main>
  );
}
