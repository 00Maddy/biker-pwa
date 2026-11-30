import React from 'react';
import { Calendar, MapPin } from 'lucide-react';

function formatDeparture(value) {
  if (!value) return 'Time not specified';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function ScheduledRideCard({ ride, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3 space-y-2 shadow-sm"
    >
      {ride.coverPhoto && <img src={ride.coverPhoto} alt="" className="w-full h-28 object-cover rounded-xl" />}
      <span className="flex items-center gap-1 text-[10px] font-semibold text-[#FF5722]">
        <Calendar className="w-3 h-3" />
        {formatDeparture(ride.departureTime)}
      </span>
      <span className="block text-xs font-bold text-slate-900">{ride.title}</span>
      <span className="flex items-center gap-1 text-[11px] text-slate-600 min-w-0">
        <MapPin className="w-3 h-3 shrink-0 text-[#FF5722]" />
        <span className="truncate">
          {ride.meetingPoint?.name || 'Meeting point'} → {ride.destination?.name || 'Destination'}
        </span>
      </span>
    </button>
  );
}
