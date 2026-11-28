import React from 'react';
import { Gauge, Users, Compass, ChevronRight, MapPin, Calendar, Flame } from 'lucide-react';

export default function CruizrHomeRideSheet({
  onStartRide,
  onJoinFriends,
  onSoloRide,
  onOpenDestination,
  onOpenSchedule,
  onOpenTripPlanner
}) {
  return (
    <div className="absolute bottom-14 sm:bottom-16 left-0 right-0 z-[500] px-3 pb-2 flex flex-col items-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md bg-white/95 backdrop-blur-md rounded-t-3xl sm:rounded-3xl p-4 shadow-xl border border-slate-200/90 flex flex-col space-y-3 animate-in slide-in-from-bottom duration-200">
        {/* Drag handle */}
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />

        {/* Row 1: 3 Action Cards matching Cruizr screenshot 13.16.04 */}
        <div className="grid grid-cols-3 gap-2">
          {/* Card 1: Start Ride (Coral) */}
          <div
            onClick={onStartRide}
            className="cursor-pointer bg-[#FF5722] hover:bg-[#F4511E] active:scale-95 text-white rounded-2xl p-2.5 flex flex-col justify-between shadow-md transition h-24"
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
          </div>

          {/* Card 2: Join Friends (White Card) */}
          <div
            onClick={onJoinFriends}
            className="cursor-pointer bg-white hover:bg-slate-50 active:scale-95 text-slate-900 border border-slate-200 rounded-2xl p-2.5 flex flex-col justify-between shadow-sm transition h-24"
          >
            <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <div>
              <h4 className="text-xs font-bold tracking-tight leading-tight">Join friends</h4>
              <p className="text-[9px] text-slate-500 leading-tight">Enter Convoy</p>
            </div>
          </div>

          {/* Card 3: Solo Ride (White Card) */}
          <div
            onClick={onSoloRide}
            className="cursor-pointer bg-white hover:bg-slate-50 active:scale-95 text-slate-900 border border-slate-200 rounded-2xl p-2.5 flex flex-col justify-between shadow-sm transition h-24"
          >
            <div className="w-7 h-7 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center">
              <Compass className="w-4 h-4 text-[#FF5722]" />
            </div>
            <div>
              <h4 className="text-xs font-bold tracking-tight leading-tight">Solo Ride</h4>
              <p className="text-[9px] text-slate-500 leading-tight">Free Cruise</p>
            </div>
          </div>
        </div>

        {/* Row 2: Filter & Action Pills matching Cruizr UI */}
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
