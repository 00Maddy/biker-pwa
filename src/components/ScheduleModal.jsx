import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Flag,
  Users,
  Plus,
  Trash2,
  Share2,
  ExternalLink,
  Check,
  X,
  Compass,
  AlertCircle,
  Sparkles,
  Bike
} from 'lucide-react';
import { cloudSync } from '../services/cloudSync';

export default function ScheduleModal({
  isOpen,
  onClose,
  roomCode,
  currentUser,
  myLocation,
  hasGpsFix,
  onStartScheduledRide,
  onOpenTripPlanner
}) {
  const [tab, setTab] = useState('LIST'); // 'LIST' or 'CREATE'
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [meetingName, setMeetingName] = useState('');
  const [meetingLat, setMeetingLat] = useState('');
  const [meetingLng, setMeetingLng] = useState('');
  const [destName, setDestName] = useState('');
  const [destLat, setDestLat] = useState('');
  const [destLng, setDestLng] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadRides();
    }
  }, [isOpen]);

  const loadRides = async () => {
    setLoading(true);
    setLoadError('');
    try {
      setRides(await cloudSync.fetchScheduledRides());
    } catch (error) {
      console.error('Unable to load scheduled rides:', error);
      setLoadError('Unable to load scheduled rides. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleUseCurrentLocationForMeeting = () => {
    if (hasGpsFix && myLocation?.lat != null && myLocation?.lng != null) {
      setMeetingName('Current GPS Location');
      setMeetingLat(myLocation.lat.toFixed(5));
      setMeetingLng(myLocation.lng.toFixed(5));
    }
  };

  const handleCreateRide = async (e) => {
    e.preventDefault();
    if (!title.trim() || !departureTime) return;
    if ((destLat === '') !== (destLng === '')) {
      setFormError('Enter both destination coordinates or leave both blank.');
      return;
    }
    if (new Date(departureTime) <= new Date() || Number.isNaN(new Date(departureTime).getTime())) {
      setFormError('Choose a future departure date and time.');
      return;
    }
    setFormError('');

    setLoading(true);
    const riderName = currentUser?.displayName || localStorage.getItem('bikerwala_name') || 'Organizer';

    const newRide = {
      title: title.trim(),
      departureTime,
      meetingPoint: {
        name: meetingName.trim() || 'Designated Meeting Point',
        lat: meetingLat === '' ? null : Number(meetingLat),
        lng: meetingLng === '' ? null : Number(meetingLng)
      },
      destination: {
        name: destName.trim() || 'Tour Destination',
        lat: destLat === '' ? null : Number(destLat),
        lng: destLng === '' ? null : Number(destLng)
      },
      notes: notes.trim(),
      createdBy: riderName,
      rsvps: [riderName]
    };

    try {
      const result = await cloudSync.scheduleRide(newRide);
      setSuccessMsg(result.storage === 'cloud' ? 'Ride saved to your convoy.' : 'Ride saved on this device only; cloud sync was unavailable.');
    } catch (error) {
      console.error('Unable to schedule ride:', error);
      setFormError('Unable to save the scheduled ride. Please try again.');
      setLoading(false);
      return;
    }
    setLoading(false);
    setTitle('');
    setDepartureTime('');
    setMeetingName('');
    setMeetingLat('');
    setMeetingLng('');
    setDestName('');
    setDestLat('');
    setDestLng('');
    setNotes('');

    loadRides();
    setTab('LIST');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleToggleRsvp = async (rideId) => {
    const riderName = currentUser?.displayName || localStorage.getItem('bikerwala_name') || 'Rider';
    await cloudSync.rsvpScheduledRide(rideId, riderName);
    loadRides();
  };

  const handleDeleteRide = async (rideId) => {
    if (window.confirm('Cancel and delete this scheduled ride?')) {
      await cloudSync.deleteScheduledRide(rideId);
      loadRides();
    }
  };

  // Generate Google Calendar Link
  const getGoogleCalendarUrl = (ride) => {
    const startTime = new Date(ride.departureTime);
    const endTime = new Date(startTime.getTime() + 4 * 60 * 60 * 1000); // 4-hour estimate
    const fmt = (d) => d.toISOString().replace(/-|:|\.\d\d\d/g, '');

    const details = `Bikerwala Group Tour%0ARoom: ${roomCode}%0AOrganizer: ${ride.createdBy}%0ANotes: ${encodeURIComponent(ride.notes || 'Full riding gear')}`;
    const location = encodeURIComponent(ride.meetingPoint?.name || 'Meeting Point');

    return `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ride.title)}&dates=${fmt(startTime)}/${fmt(endTime)}&details=${details}&location=${location}`;
  };

  const formatCountdown = (dateString) => {
    const diff = new Date(dateString) - new Date();
    if (diff < 0) return 'Passed / Today';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (days > 0) return `In ${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) return `In ~${hours} hour${hours > 1 ? 's' : ''}`;
    const mins = Math.floor(diff / (1000 * 60));
    return `In ~${mins} mins`;
  };

  return (
    <div className="fixed inset-0 z-[3600] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="relative w-full max-w-lg glass-panel rounded-t-[32px] sm:rounded-3xl p-6 shadow-2xl border border-white/10 text-white max-h-[90vh] overflow-y-auto animate-drawer">
        {/* Mobile Grab Handle */}
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Close Button */}
        <button
          type="button"
          aria-label="Close ride scheduler"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full glass-button text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Calendar className="w-6 h-6 text-black stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-wide">Squad Ride Scheduler</h2>
            <p className="text-xs text-gray-400">Plan Ahead • Cloud RSVP • Calendar Sync</p>
          </div>
        </div>

        {/* Success Banner */}
        {successMsg && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Dedicated Multi-Day Tour Planner CTA Banner */}
        {onOpenTripPlanner && (
          <div className="p-3 mb-4 rounded-2xl bg-gradient-to-r from-orange-500/20 via-amber-500/15 to-transparent border border-orange-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Compass className="w-5 h-5 text-[#FF5722] animate-pulse shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-white">Advanced Motorcycle Tour Planner</h4>
                <p className="text-[10px] text-gray-300">Multi-day legs, fuel alerts, T-CLOCS & hairpins</p>
              </div>
            </div>
            <button
              onClick={() => {
                onClose();
                onOpenTripPlanner();
              }}
              className="px-3 py-1.5 rounded-xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-[11px] font-black whitespace-nowrap shadow-md active:scale-95 transition"
            >
              Open Planner
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex rounded-2xl bg-black/40 p-1 mb-5 border border-white/10">
          <button
            onClick={() => setTab('LIST')}
            className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${
              tab === 'LIST' ? 'bg-amber-400 text-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            Upcoming Rides ({rides.length})
          </button>
          <button
            onClick={() => setTab('CREATE')}
            className={`flex-1 py-2 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tab === 'CREATE' ? 'bg-amber-400 text-black shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Plan New Ride</span>
          </button>
        </div>

        {/* Tab 1: List of Upcoming Scheduled Rides */}
        {tab === 'LIST' && (
          <div className="space-y-4">
            {loading ? (
              <p role="status" className="text-sm text-gray-300">Loading scheduled rides...</p>
            ) : loadError ? (
              <p role="alert" className="text-sm text-red-300">{loadError}</p>
            ) : rides.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-2xl bg-white/5 border border-white/5">
                <Calendar className="w-10 h-10 text-gray-500 mx-auto mb-2" />
                <div className="text-sm font-bold text-gray-300">No scheduled rides yet</div>
                <div className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                  Plan your next breakfast ride or weekend tour so squad members can RSVP and add it to their calendars.
                </div>
                <button
                  onClick={() => setTab('CREATE')}
                  className="mt-4 px-4 py-2 rounded-xl bg-amber-400 text-black font-extrabold text-xs shadow-md"
                >
                  + Plan First Ride
                </button>
              </div>
            ) : (
              rides.map((ride) => {
                const myName = currentUser?.displayName || localStorage.getItem('bikerwala_name') || 'Rider';
                const hasRsvpd = (ride.rsvps || []).includes(myName);
                const departureFormatted = new Date(ride.departureTime).toLocaleString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                });

                return (
                  <div
                    key={ride.id}
                    className="p-4 rounded-3xl bg-black/40 border border-white/10 hover:border-amber-400/40 shadow-xl space-y-3 transition-all"
                  >
                    {/* Title & Countdown */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-black text-white leading-tight">{ride.title}</div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-amber-400 font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{departureFormatted}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black">
                            {formatCountdown(ride.departureTime)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteRide(ride.id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg transition-all"
                        title="Cancel Ride"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Route Details */}
                    <div className="p-3 rounded-2xl bg-white/5 space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-gray-300">
                        <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-gray-400">Meet:</span>
                        <strong className="text-white truncate">{ride.meetingPoint?.name}</strong>
                      </div>

                      <div className="flex items-center gap-2 text-gray-300">
                        <Flag className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span className="text-gray-400">Dest:</span>
                        <strong className="text-white truncate">{ride.destination?.name}</strong>
                      </div>

                      {ride.notes && (
                        <div className="text-[11px] text-gray-400 italic pt-1 border-t border-white/5">
                          💬 "{ride.notes}"
                        </div>
                      )}
                    </div>

                    {/* RSVPs */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <Users className="w-4 h-4 text-amber-400" />
                        <span>Going ({ride.rsvps?.length || 0}):</span>
                        <span className="text-white font-bold truncate max-w-[150px]">
                          {(ride.rsvps || []).join(', ') || 'No RSVPs'}
                        </span>
                      </div>

                      <span className="text-[10px] text-gray-500">By {ride.createdBy}</span>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                      {/* RSVP Button */}
                      <button
                        onClick={() => handleToggleRsvp(ride.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${
                          hasRsvpd
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-white/10 text-gray-300 hover:text-white'
                        }`}
                      >
                        <Bike className="w-3.5 h-3.5" />
                        <span>{hasRsvpd ? "I'm In ✓" : "RSVP"}</span>
                      </button>

                      {/* Google Calendar Link */}
                      <a
                        href={getGoogleCalendarUrl(ride)}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2 px-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-black flex items-center justify-center gap-1 text-center transition-all"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Calendar</span>
                      </a>

                      {/* Start Ride Now */}
                      <button
                        onClick={async () => {
                          if (await onStartScheduledRide?.(ride) !== false) onClose();
                        }}
                        className="py-2 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black text-xs font-black flex items-center justify-center gap-1 shadow-md hover:brightness-110 transition-all cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Create / Plan New Ride Form */}
        {tab === 'CREATE' && (
          <form onSubmit={handleCreateRide} className="space-y-4">
            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block mb-1">
                Tour / Ride Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sunday Sunrise Breakfast Ride"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block mb-1">
                Departure Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm font-bold text-amber-400 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Meeting Point */}
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Meeting Point
                </label>
                <button
                  type="button"
                  onClick={handleUseCurrentLocationForMeeting}
                  disabled={!hasGpsFix}
                  className="text-[10px] text-amber-300 font-bold underline disabled:opacity-50"
                >
                  Use My Current GPS
                </button>
              </div>

              <input
                type="text"
                required
                placeholder="Meeting Point Name (e.g. Shell Petrol Bunk)"
                value={meetingName}
                onChange={(e) => { setMeetingName(e.target.value); setMeetingLat(''); setMeetingLng(''); }}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Destination */}
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-2">
              <label className="text-[11px] font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" /> Final Destination
              </label>

              <input
                type="text"
                required
                placeholder="Destination Name (e.g. Nandi Hills Viewpoint)"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <p className="text-[10px] text-gray-400">Coordinates are optional for planning, but required to start navigation.</p>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="any" min="-90" max="90" aria-label="Destination latitude" placeholder="Latitude" value={destLat} onChange={(e) => setDestLat(e.target.value)} className="w-full min-w-0 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white" />
                <input type="number" step="any" min="-180" max="180" aria-label="Destination longitude" placeholder="Longitude" value={destLng} onChange={(e) => setDestLng(e.target.value)} className="w-full min-w-0 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white" />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block mb-1">
                Gear & Safety Notes (Optional)
              </label>
              <textarea
                rows="2"
                placeholder="e.g. Full tank before 6:00 AM, rain jacket recommended"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            {formError && <p role="alert" className="text-xs text-red-300">{formError}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-black font-black text-sm uppercase tracking-wider shadow-xl transition-all cursor-pointer"
            >
              {loading ? 'Saving...' : 'Save scheduled ride'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
