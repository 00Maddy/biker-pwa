import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Image, Calendar, Clock, Users, Shield, 
  MapPin, Zap, ChevronRight, Check
} from 'lucide-react';

export default function BikerwalaRideDetailsModal({
  isOpen,
  onClose,
  destination,
  selectedRoute,
  currentLocationName = 'Current Location',
  onStartInstantRide,
  onScheduleLater
}) {
  const [rideName, setRideName] = useState('');
  const [scheduleError, setScheduleError] = useState('');
  const [coverPhoto, setCoverPhoto] = useState(null);
  const [coverError, setCoverError] = useState('');
  const [coverReading, setCoverReading] = useState(false);
  const coverReaderRef = useRef(null);
  const [category, setCategory] = useState('CASUAL'); // 'CASUAL', 'TRAINING', 'COFFEE RIDE'
  const [difficulty, setDifficulty] = useState('MODERATE'); // 'EASY', 'MODERATE', 'HARD'
  const [pelotonLimit, setPelotonLimit] = useState(5);

  const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const getInitialDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return localDate(d);
  };

  const getInitialTime = () => '06:00';

  const [rolloutDate, setRolloutDate] = useState(getInitialDate);
  const [rolloutTime, setRolloutTime] = useState(getInitialTime);
  const [composition, setComposition] = useState('all'); // 'all', 'women'
  useEffect(() => {
    coverReaderRef.current?.abort();
    setRideName(destination?.name ? `Ride to ${destination.name}` : '');
    setScheduleError('');
    setCoverPhoto(null);
    setCoverError('');
    setCoverReading(false);
    return () => coverReaderRef.current?.abort();
  }, [destination]);

  const setPresetToday = () => {
    const d = new Date();
    setRolloutDate(localDate(d));
  };

  const setPresetTomorrow = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setRolloutDate(localDate(d));
    setRolloutTime('06:00');
  };

  const setPresetWeekend = () => {
    const d = new Date();
    const day = d.getDay();
    const diff = (6 - day + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    setRolloutDate(localDate(d));
    setRolloutTime('06:30');
  };

  const formatDisplayBadge = () => {
    if (!rolloutDate) return 'Select Date';
    try {
      const [year, month, day] = rolloutDate.split('-').map(Number);
      const d = new Date(year, month - 1, day);
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      
      let timeStr = rolloutTime || '06:00';
      const [h, m] = timeStr.split(':').map(Number);
      const period = h >= 12 ? 'PM' : 'AM';
      const displayHours = ((h + 11) % 12 + 1);
      const formattedTime = `${displayHours}:${String(m).padStart(2, '0')} ${period}`;

      return `${dateStr} • ${formattedTime}`;
    } catch {
      return `${rolloutDate} ${rolloutTime}`;
    }
  };

  if (!isOpen || !destination) return null;

  const distanceKmStr = selectedRoute?.distanceKm || 'Unavailable';
  const handleCoverChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    coverReaderRef.current?.abort();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 300 * 1024) {
      setCoverPhoto(null);
      setCoverReading(false);
      setCoverError('Choose a JPEG, PNG or WebP image up to 300 KB.');
      event.target.value = '';
      return;
    }
    setCoverReading(true);
    const reader = new FileReader();
    coverReaderRef.current = reader;
    reader.onload = () => {
      setCoverPhoto(reader.result);
      setCoverError('');
      setCoverReading(false);
    };
    reader.onerror = () => {
      console.error('Unable to read ride cover photo:', reader.error);
      setCoverError('Unable to read this image. Please try another.');
      setCoverReading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bikerwala-fullscreen-form fixed inset-0 z-[700] bg-bikerwala-surface-muted flex flex-col font-sans select-none animate-in slide-in-from-right duration-200 overflow-hidden">
      {/* Top Header */}
      <div className="h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm">
        <button
          type="button"
          aria-label="Back to route"
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-800 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-sm font-black text-slate-900 tracking-tight">
          Ride Details
        </h2>
        <div className="w-10" />
      </div>

      {/* Scrollable Content matching screenshots 14.45.25 & 14.45.24 (3) */}
      <div className="flex-1 overflow-y-auto p-4 max-w-md mx-auto w-full space-y-4 pb-12">
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            RIDE COVER PHOTO (OPTIONAL)
          </label>
          <label className="w-full bg-white border-2 border-dashed border-slate-200 rounded-3xl p-3.5 flex items-center gap-3 cursor-pointer">
            {coverPhoto ? <img src={coverPhoto} alt="" className="w-11 h-11 rounded-xl object-cover" /> : <Image className="w-8 h-8 text-[#FF5722]" />}
            <span className="text-xs font-bold text-slate-900">Choose cover photo <span className="block text-[10px] font-normal text-slate-500">JPEG, PNG or WebP up to 300 KB</span></span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} className="sr-only" />
          </label>
          {coverError && <p role="alert" className="mt-1 text-xs text-red-600">{coverError}</p>}
        </div>

        {/* 2. RIDE NAME */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            RIDE NAME
          </label>
          <input
            type="text"
            value={rideName}
            onChange={(e) => setRideName(e.target.value)}
            placeholder="e.g., Sunday Nandi Hills Pace"
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FF5722] transition"
          />
        </div>

        {/* 3. RIDE CATEGORY */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            RIDE CATEGORY
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'CASUAL', label: 'CASUAL' },
              { id: 'TRAINING', label: 'TRAINING' },
              { id: 'COFFEE RIDE', label: 'COFFEE RIDE' }
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`py-3 rounded-2xl text-[11px] font-black transition-all ${
                  category === cat.id
                    ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30 scale-[1.02]'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4. DIFFICULTY TIER */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            DIFFICULTY TIER
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'EASY', label: 'EASY' },
              { id: 'MODERATE', label: 'MODERATE' },
              { id: 'HARD', label: 'HARD' }
            ].map(diff => (
              <button
                key={diff.id}
                type="button"
                onClick={() => setDifficulty(diff.id)}
                className={`py-3 rounded-2xl text-[11px] font-black transition-all ${
                  difficulty === diff.id
                    ? 'bg-[#F59E0B] text-white shadow-md shadow-[#F59E0B]/30 scale-[1.02]'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {diff.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5. DISTANCE & PELOTON LIMIT */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              DISTANCE
            </label>
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-black text-slate-900 flex items-center justify-between">
              <span>{distanceKmStr.replace(' km', '')}</span>
              <span className="text-[10px] font-bold text-slate-400">KM</span>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              PELOTON LIMIT
            </label>
            <div className="w-full bg-white border border-slate-200 rounded-2xl px-3 py-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPelotonLimit(p => Math.max(2, p - 1))}
                className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-black text-xs text-slate-700"
              >
                -
              </button>
              <span className="text-xs font-black text-slate-900">{pelotonLimit} <span className="text-[10px] font-bold text-slate-400">PAX</span></span>
              <button
                type="button"
                onClick={() => setPelotonLimit(p => Math.min(25, p + 1))}
                className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-black text-xs text-slate-700"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* 6. ROLLOUT DATE & TIME PICKER */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <span>🏁</span> ROLLOUT DATE & TIME
            </label>
            <span className="text-[10px] font-black text-[#FF5722] bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
              {formatDisplayBadge()}
            </span>
          </div>

          {/* Quick Presets for bikers */}
          <div className="flex items-center gap-1.5 mb-2 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={setPresetToday}
              className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold whitespace-nowrap transition cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={setPresetTomorrow}
              className="px-2.5 py-1 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF5722] border border-orange-200 text-[10px] font-bold whitespace-nowrap transition cursor-pointer"
            >
              Tomorrow Morning
            </button>
            <button
              type="button"
              onClick={setPresetWeekend}
              className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold whitespace-nowrap transition cursor-pointer"
            >
              This Weekend
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Native Date Picker */}
            <div className="bg-white border-2 border-slate-200 focus-within:border-[#FF5722] rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-sm transition">
              <Calendar className="w-4 h-4 text-[#FF5722] shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-[9px] font-bold text-slate-400 uppercase block leading-none mb-1">Select Date</span>
                <input
                  type="date"
                  min={localDate(new Date())}
                  value={rolloutDate}
                  onChange={(e) => setRolloutDate(e.target.value)}
                  className="text-xs font-black text-slate-800 bg-transparent focus:outline-none w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Native Time Picker */}
            <div className="bg-white border-2 border-slate-200 focus-within:border-[#FF5722] rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-sm transition">
              <Clock className="w-4 h-4 text-[#FF5722] shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-[9px] font-bold text-slate-400 uppercase block leading-none mb-1">Select Time</span>
                <input
                  type="time"
                  value={rolloutTime}
                  onChange={(e) => setRolloutTime(e.target.value)}
                  className="text-xs font-black text-slate-800 bg-transparent focus:outline-none w-full cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 7. PELOTON COMPOSITION */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            PELOTON COMPOSITION
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setComposition('all')}
              className={`py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all ${
                composition === 'all'
                  ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30 scale-[1.02]'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>🌍 Open to All</span>
            </button>

            <button
              type="button"
              onClick={() => setComposition('women')}
              className={`py-3 rounded-2xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all ${
                composition === 'women'
                  ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30 scale-[1.02]'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>🙋‍♀️ Women-Only</span>
            </button>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Rider limits and composition are informational and are not enforced.</p>
        </div>

        <div>
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ride visibility</h3>
          <p className="mt-1 text-xs text-slate-600">Scheduled rides are saved for your convoy or on this device. Public discovery and privacy controls are not available.</p>
        </div>

        {/* 9. TELEMETRY & ROUTE MAP SUMMARY */}
        <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-2.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            TELEMETRY & ROUTE MAP
          </label>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <p className="text-xs font-bold text-slate-800 truncate">
                START: {currentLocationName}
              </p>
            </div>
            {destination.stops?.map((st, i) => (
              <div key={i} className="flex items-center gap-2 pl-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <p className="text-[11px] font-semibold text-amber-800 truncate">
                  STOP {i + 1}: {st.name}
                </p>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
              <p className="text-xs font-bold text-slate-800 truncate">
                FINISH: {destination.name}
              </p>
            </div>
          </div>
        </div>

        {/* 10. PRIMARY & SECONDARY ACTION BUTTONS */}
        <div className="space-y-2.5 pt-2">
          {/* Coral Button: START INSTANT RIDE NOW */}
          <button
            disabled={coverReading}
            onClick={() => onStartInstantRide({
              rideName,
              category,
              difficulty,
              pelotonLimit,
              rolloutDate,
              rolloutTime,
              composition,
              coverPhoto
            })}
            className="w-full py-4 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-black shadow-lg shadow-[#FF5722]/30 flex items-center justify-center gap-2 transition active:scale-98 tracking-wider uppercase disabled:opacity-50"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>START INSTANT RIDE NOW</span>
          </button>

          {/* Bordered Button: SCHEDULE FOR LATER */}
          <button
            disabled={coverReading}
            onClick={() => {
              const departure = new Date(`${rolloutDate}T${rolloutTime}`);
              if (!rolloutDate || !rolloutTime || Number.isNaN(departure.getTime()) || departure <= new Date()) {
                setScheduleError('Choose a future departure date and time.');
                return;
              }
              setScheduleError('');
              onScheduleLater({ rideName, category, difficulty, pelotonLimit, composition, rolloutDate, rolloutTime, displayRollout: formatDisplayBadge(), destination, selectedRoute, coverPhoto });
            }}
            className="w-full py-3.5 rounded-2xl bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-black flex items-center justify-center gap-2 transition active:scale-98 tracking-wider uppercase disabled:opacity-50"
          >
            <Calendar className="w-4 h-4 text-[#FF5722]" />
            <span>SCHEDULE FOR LATER</span>
          </button>
          {scheduleError && <p role="alert" className="text-xs font-semibold text-red-600">{scheduleError}</p>}
        </div>
      </div>
    </div>
  );
}