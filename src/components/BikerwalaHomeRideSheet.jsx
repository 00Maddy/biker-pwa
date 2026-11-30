import React from 'react';
import { Gauge, Users, Compass, ChevronRight, MapPin, Calendar } from 'lucide-react';
import ScheduledRideCard from './ScheduledRideCard';

export default function BikerwalaHomeRideSheet({
  onStartRide,
  onJoinFriends,
  onSoloRide,
  onOpenDestination,
  onOpenSchedule,
  onOpenTripPlanner,
  scheduledRides,
  ridesLoading,
  ridesError
}) {
  return (
    <div className="bikerwala-home-sheet absolute bottom-14 sm:bottom-16 left-0 right-0 z-[500] px-3 pb-2 flex flex-col items-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md max-h-[58vh] overflow-y-auto bg-white/95 backdrop-blur-md rounded-t-3xl sm:rounded-3xl p-4 shadow-xl border border-slate-200/90 flex flex-col space-y-3 animate-in slide-in-from-bottom duration-200">
        {/* Drag handle */}
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />

        {/* Row 1: 3 Action Cards matching Bikerwala screenshot 13.16.04 */}
        <div className="grid grid-cols-3 gap-2">
          {/* Card 1: Start Ride (Coral) */}
          <button
            type="button"
            onClick={onStartRide}
            className="text-left cursor-pointer bg-[#FF5722] hover:bg-[#F4511E] active:scale-95 text-white rounded-2xl p-2.5 flex flex-col justify-between shadow-md transition h-24"
          >
            <div className="flex items-center justify-between">
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                <Gauge className="w-4 h-4 text-white" />
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-white/80" />
            </div>
            <div>
              <h4 className="text-xs font-black tracking-tight leading-tight">Start Ride</h4>
              <p className="text-[9px] text-white/90 leading-tight">Create & Go</p>
            </div>
          </button>

          {/* Card 2: Join Friends (White Card) */}
          <button
            type="button"
            onClick={onJoinFriends}
            className="text-left cursor-pointer bg-white hover:bg-slate-50 active:scale-95 text-slate-900 border border-slate-200 rounded-2xl p-2.5 flex flex-col justify-between shadow-sm transition h-24"
          >
            <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <div>
              <h4 className="text-xs font-bold tracking-tight leading-tight">Join friends</h4>
              <p className="text-[9px] text-slate-500 leading-tight">Enter Convoy</p>
            </div>
          </button>

          {/* Card 3: Solo Ride (White Card) */}
          <button
            type="button"
            onClick={onSoloRide}
            className="text-left cursor-pointer bg-white hover:bg-slate-50 active:scale-95 text-slate-900 border border-slate-200 rounded-2xl p-2.5 flex flex-col justify-between shadow-sm transition h-24"
          >
            <div className="w-7 h-7 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center">
              <Compass className="w-4 h-4 text-[#FF5722]" />
            </div>
            <div>
              <h4 className="text-xs font-bold tracking-tight leading-tight">Solo Ride</h4>
              <p className="text-[9px] text-slate-500 leading-tight">Free Cruise</p>
            </div>
          </button>
        </div>

        <section aria-labelledby="scheduled-rides-heading" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 id="scheduled-rides-heading" className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#FF5722]" />
              Scheduled rides
            </h2>
            <button type="button" onClick={onOpenSchedule} className="text-[11px] font-bold text-[#FF5722]">
              See all
            </button>
          </div>
          {ridesLoading ? (
            <p className="text-xs text-slate-500" role="status">Loading scheduled rides...</p>
          ) : ridesError ? (
            <p className="text-xs text-red-600" role="alert">{ridesError}</p>
          ) : scheduledRides.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-500">
              No scheduled rides yet. Plan a ride to see it here.
            </p>
          ) : (
            scheduledRides.slice(0, 2).map((ride) => (
              <ScheduledRideCard key={ride.id} ride={ride} onOpen={onOpenSchedule} />
            ))
          )}
        </section>

        {/* Row 2: Filter & Action Pills matching Bikerwala UI */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button 
            onClick={onOpenTripPlanner}
            className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF5722] to-amber-500 text-white text-[11px] font-black flex items-center gap-1 shadow-sm whitespace-nowrap cursor-pointer hover:opacity-95 active:scale-95 transition"
          >
            <Compass className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>Trip Planner</span>
          </button>
          <button 
            onClick={onOpenSchedule}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Calendar className="w-3 h-3 text-[#FF5722]" />
            <span>Scheduled Tours</span>
          </button>
          <button 
            onClick={onOpenDestination}
            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <MapPin className="w-3 h-3 text-slate-500" />
            <span>Destinations</span>
          </button>
        </div>
      </div>
    </div>
  );
}
