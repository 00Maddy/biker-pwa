import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Navigation, Plus, Save, Share2, Trash2, Upload } from 'lucide-react';
import { cloudSync } from '../services/cloudSync';
import { downloadGPXFile, exportToGPX, parseGPX } from '../utils/gpxParser';
import { fuelEstimate, positionFromInputs, segmentedTrackDistanceKm } from '../utils/tripPlanner';

const checks = [
  'Tyres and wheels',
  'Controls and brakes',
  'Lights and indicators',
  'Oil and other fluids',
  'Chain condition and tension',
  'Chassis and fasteners',
  'Stands',
  'Helmet and protective gear',
  'Weather protection',
  'Tyre repair kit and tools',
  'First aid and hydration',
  'Documents'
];

const newLeg = (day) => ({
  day, title: `Day ${day}`, destination: { name: '', lat: '', lng: '' }, stops: [],
  distanceKm: '', trackSegments: [], trackPoints: []
});
const newPlan = () => ({
  id: `trip-${Date.now()}`, schemaVersion: 2, title: '', daysCount: 1,
  legs: [newLeg(1)], fuel: { tank: '', mileage: '', reserve: '', price: '' }
});
const fieldClass = 'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';

export default function BikerwalaTripPlannerModal({
  isOpen, onClose, hasGpsFix, onShowTrack, onApplyTripToNavigation, onStartActiveRide
}) {
  const [tripPlan, setTripPlan] = useState(newPlan);
  const [selectedLegIndex, setSelectedLegIndex] = useState(0);
  const [tab, setTab] = useState('itinerary');
  const [checklist, setChecklist] = useState(() => checks.map(() => false));
  const [stop, setStop] = useState({ name: '', lat: '', lng: '', type: 'fuel' });
  const [savedTrips, setSavedTrips] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    cloudSync.fetchTripPlans().then((plans) => {
      if (active) setSavedTrips(plans);
    }).catch((err) => {
      console.error('Unable to load saved trips:', err);
      if (active) setError('Unable to load saved trips from this device.');
    });
    return () => { active = false; };
  }, [isOpen]);

  if (!isOpen) return null;
  const leg = tripPlan.legs[selectedLegIndex] || tripPlan.legs[0];
  const legacy = tripPlan.schemaVersion !== 2;
  const segments = leg.trackSegments?.length ? leg.trackSegments : (leg.trackPoints?.length ? [leg.trackPoints] : []);
  const trackPoints = segments.flat();
  const trackDistance = segmentedTrackDistanceKm(segments);
  const distance = trackDistance ?? (String(leg.distanceKm ?? '').trim() !== '' && Number(leg.distanceKm) >= 0 ? Number(leg.distanceKm) : null);
  const fuel = tripPlan.fuel || {};
  const estimate = fuelEstimate(fuel.tank, fuel.mileage, fuel.reserve, distance, fuel.price);

  const updateLeg = (update) => setTripPlan((previous) => ({
    ...previous,
    legs: previous.legs.map((item, index) => index === selectedLegIndex ? { ...item, ...update } : item)
  }));
  const updateDestination = (field, value) => updateLeg({ destination: { ...leg.destination, [field]: value } });
  const clearNotice = () => { setError(''); setMessage(''); };

  const addStop = () => {
    const position = positionFromInputs(stop.lat, stop.lng);
    if (!stop.name.trim() || !position) {
      setError('Enter a stop name and valid latitude and longitude.');
      return;
    }
    updateLeg({ stops: [...(leg.stops || []), { ...stop, ...position, name: stop.name.trim(), id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }] });
    setStop({ name: '', lat: '', lng: '', type: 'fuel' });
    clearNotice();
  };

  const save = async () => {
    clearNotice();
    if (!tripPlan.title.trim()) { setError('Enter a trip name before saving.'); return; }
    setBusy(true);
    let saved = false;
    try {
      const result = await cloudSync.saveTripPlan(tripPlan);
      if (!result.success) throw new Error(result.error || 'Save failed');
      saved = true;
      setMessage(result.storage === 'cloud' ? 'Trip saved to cloud and this device.' : 'Trip saved on this device only; cloud sync was unavailable.');
      setSavedTrips(await cloudSync.fetchTripPlans());
    } catch (err) {
      console.error(saved ? 'Unable to refresh saved trips:' : 'Unable to save trip:', err);
      setError(saved ? 'Trip was saved, but the saved-trip list could not be refreshed.' : 'Unable to save the trip. Check device storage and try again.');
    } finally { setBusy(false); }
  };

  const importFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!window.confirm('Replace the current itinerary with this GPX track?')) return;
    const reader = new FileReader();
    reader.onerror = () => setError('Could not read the GPX file.');
    reader.onload = () => {
      try {
        const parsed = parseGPX(reader.result);
        const hasTrack = parsed.trackPoints.length > 0;
        if (hasTrack && segmentedTrackDistanceKm(parsed.trackSegments) === null) throw new Error('GPX needs a track segment with at least two valid points');
        if (!hasTrack && !parsed.waypoints.length) throw new Error('GPX has no usable points');
        const last = hasTrack ? parsed.trackPoints[parsed.trackPoints.length - 1] : parsed.waypoints[parsed.waypoints.length - 1];
        const waypoints = hasTrack ? parsed.waypoints : parsed.waypoints.slice(0, -1);
        const imported = {
          ...newLeg(1),
          title: 'Imported track',
          destination: { name: hasTrack ? 'GPX track end' : last.name, lat: last.lat, lng: last.lng },
          stops: waypoints.map((point, index) => ({ ...point, id: `waypoint-${index}`, type: point.type || 'scenic' })),
          trackPoints: parsed.trackPoints,
          trackSegments: parsed.trackSegments
        };
        setTripPlan({ ...newPlan(), title: file.name.replace(/\.gpx$/i, ''), legs: [imported] });
        setSelectedLegIndex(0);
        setStop({ name: '', lat: '', lng: '', type: 'fuel' });
        setChecklist(checks.map(() => false));
        setTab('itinerary');
        setMessage(hasTrack ? 'GPX track imported. Its distance follows the recorded points, not a road route.' : 'GPX waypoints imported. The last waypoint is the destination.');
        setError('');
      } catch (err) {
        console.error('Unable to import GPX:', err);
        setError('Could not import GPX. Provide valid waypoints or a track with at least two coordinates.');
      }
    };
    reader.readAsText(file);
  };

  const exportFile = () => {
    const waypoints = [...(leg.stops || []), ...(trackPoints.length ? [] : [leg.destination])]
      .filter((point) => positionFromInputs(point?.lat, point?.lng))
      .map((point) => ({ ...point, ...positionFromInputs(point.lat, point.lng) }));
    if (!trackPoints.length && !waypoints.length) { setError('Add a destination or import a track before exporting.'); return; }
    const title = tripPlan.title.trim() || 'Trip';
    const xml = exportToGPX(title, trackPoints, waypoints, segments);
    downloadGPXFile(`${title.replace(/[^a-z0-9_-]+/gi, '_')}.gpx`, xml);
    clearNotice();
  };

  const share = async () => {
    const title = tripPlan.title.trim() || 'Untitled trip';
    const text = `${title}\n${tripPlan.legs.map((item) =>
      `${item.title}: ${item.destination?.name || 'Destination not set'}${item.stops?.length ? `\nStops: ${item.stops.map((point) => point.name).join(', ')}` : ''}`
    ).join('\n')}`;
    clearNotice();
    try {
      if (navigator.share) await navigator.share({ title, text });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); setMessage('Trip summary copied. This is not a join link.'); }
      else throw new Error('Sharing and clipboard unavailable');
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Unable to share trip:', err);
        setError('Unable to share or copy the trip summary.');
      }
    }
  };

  const start = async () => {
    clearNotice();
    if (legacy) { setError('This older saved plan may contain unverified locations. Create a new trip or import a GPX track.'); return; }
    if (trackPoints.length) { setError('Imported tracks can be displayed on the map, but turn-by-turn navigation along the track is not supported.'); return; }
    const position = positionFromInputs(leg.destination?.lat, leg.destination?.lng);
    if (!leg.destination?.name?.trim() || !position) { setError('Enter a destination name and valid coordinates.'); return; }
    if (!hasGpsFix) { setError('A current GPS position is required to start navigation.'); return; }
    if ((leg.stops || []).some((item) => !positionFromInputs(item.lat, item.lng))) { setError('Every stop needs valid coordinates.'); return; }
    setBusy(true);
    try {
      const applied = await onApplyTripToNavigation({
        destination: { ...leg.destination, ...position },
        stops: (leg.stops || []).map((item) => ({ ...item, ...positionFromInputs(item.lat, item.lng) })),
        title: `${tripPlan.title.trim() || 'Trip'} - ${leg.title}`
      });
      if (applied === false) return;
      onStartActiveRide({ name: `${tripPlan.title.trim() || 'Trip'} (Day ${leg.day})`, destination: leg.destination.name, type: 'convoy' });
      onClose();
    } catch (err) {
      console.error('Unable to start trip:', err);
      setError('Unable to start this trip. Please try again.');
    } finally { setBusy(false); }
  };

  const loadSaved = (saved) => {
    if (!Array.isArray(saved.legs) || !saved.legs.length) { setError('This saved trip has no usable itinerary.'); return; }
    setTripPlan(saved);
    setSelectedLegIndex(0);
    setStop({ name: '', lat: '', lng: '', type: 'fuel' });
    setChecklist(checks.map(() => false));
    setTab('itinerary');
    clearNotice();
  };

  const buttonClass = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50';
  return (
    <div className="fixed inset-0 z-[700] flex flex-col overflow-hidden bg-[#F8FAFC] font-sans text-slate-900">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white p-3">
        <button type="button" aria-label="Back" onClick={onClose} className={buttonClass}><ArrowLeft className="h-4 w-4" /></button>
        <input aria-label="Trip name" value={tripPlan.title || ''} onChange={(event) => setTripPlan({ ...tripPlan, title: event.target.value })} placeholder="Trip name" className={`${fieldClass} flex-1 font-bold`} />
        <button type="button" aria-label="Share trip summary" onClick={share} className={buttonClass}><Share2 className="h-4 w-4" /></button>
      </header>
      <nav aria-label="Trip planner sections" className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white p-2">
        {[['itinerary', 'Itinerary'], ['fuel', 'Fuel estimate'], ['elevation', 'Elevation & weather'], ['checklist', 'Checklist'], ['saved', 'Saved & GPX']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`${buttonClass} whitespace-nowrap ${tab === id ? 'border-orange-500 text-orange-700' : ''}`}>{label}</button>
        ))}
      </nav>
      <main className="mx-auto w-full max-w-md flex-1 space-y-4 overflow-y-auto p-4">
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        {legacy && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Older saved trip: locations and estimates may be unverified. Create a new trip or import a GPX track to navigate safely.</p>}
        {tab === 'itinerary' && <>
          <div className="flex flex-wrap gap-2">
            {tripPlan.legs.map((item, index) => <button key={index} type="button" aria-pressed={selectedLegIndex === index} onClick={() => {
              if (index !== selectedLegIndex) {
                setSelectedLegIndex(index);
                setChecklist(checks.map(() => false));
                setStop({ name: '', lat: '', lng: '', type: 'fuel' });
              }
            }} className={`${buttonClass} ${selectedLegIndex === index ? 'border-orange-500 text-orange-700' : ''}`}>Day {item.day || index + 1}</button>)}
            <button type="button" onClick={() => {
              const next = tripPlan.legs.length + 1;
              setTripPlan({ ...tripPlan, daysCount: next, legs: [...tripPlan.legs, newLeg(next)] });
              setSelectedLegIndex(next - 1);
              setChecklist(checks.map(() => false));
              setStop({ name: '', lat: '', lng: '', type: 'fuel' });
            }} className={buttonClass}><Plus className="inline h-4 w-4" /> Add day</button>
          </div>
          <label className="block text-xs font-bold">Day title<input className={`${fieldClass} mt-1`} value={leg.title || ''} onChange={(event) => updateLeg({ title: event.target.value })} /></label>
          <p className="text-xs text-slate-600">Navigation starts from your current GPS position. Route style selection is unavailable; the routing service uses its standard driving profile.</p>
          {trackPoints.length > 0 && <div className="space-y-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
            <p>Imported track: {trackPoints.length} points{trackDistance !== null ? `, approximately ${trackDistance.toFixed(1)} km` : ''}. Turn-by-turn navigation along this track is unavailable.</p>
            <button type="button" className={buttonClass} onClick={() => onShowTrack({ trackPoints, trackSegments: segments, waypoints: leg.stops || [] })}>Show track on map</button>
          </div>}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
            <h2 className="font-bold">Destination</h2>
            <label className="block text-xs font-bold">Name<input className={`${fieldClass} mt-1`} value={leg.destination?.name || ''} onChange={(event) => updateDestination('name', event.target.value)} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold">Latitude<input type="number" step="any" min="-90" max="90" className={`${fieldClass} mt-1`} value={leg.destination?.lat ?? ''} disabled={trackPoints.length > 0} onChange={(event) => updateDestination('lat', event.target.value)} /></label>
              <label className="text-xs font-bold">Longitude<input type="number" step="any" min="-180" max="180" className={`${fieldClass} mt-1`} value={leg.destination?.lng ?? ''} disabled={trackPoints.length > 0} onChange={(event) => updateDestination('lng', event.target.value)} /></label>
            </div>
            {!trackPoints.length && <label className="block text-xs font-bold">Planned distance in km (optional, for fuel estimate)<input type="number" min="0" step="any" className={`${fieldClass} mt-1`} value={leg.distanceKm ?? ''} onChange={(event) => updateLeg({ distanceKm: event.target.value })} /></label>}
          </section>
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
            <h2 className="font-bold">Stops</h2>
            {(leg.stops || []).map((item, index) => <div key={item.id || index} className="flex items-center justify-between gap-2 text-sm"><span className="min-w-0 flex-1">{item.name} ({item.lat}, {item.lng})</span><button type="button" aria-label={`Move ${item.name} up`} disabled={index === 0} onClick={() => {
              const stops = [...leg.stops];
              [stops[index - 1], stops[index]] = [stops[index], stops[index - 1]];
              updateLeg({ stops });
            }} className={buttonClass}>↑</button><button type="button" aria-label={`Remove ${item.name}`} onClick={() => updateLeg({ stops: leg.stops.filter((_, i) => i !== index) })} className={buttonClass}><Trash2 className="h-4 w-4" /></button></div>)}
            <label className="block text-xs font-bold">Stop name<input className={`${fieldClass} mt-1`} value={stop.name} onChange={(event) => setStop({ ...stop, name: event.target.value })} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold">Stop latitude<input type="number" step="any" min="-90" max="90" className={`${fieldClass} mt-1`} value={stop.lat} onChange={(event) => setStop({ ...stop, lat: event.target.value })} /></label>
              <label className="text-xs font-bold">Stop longitude<input type="number" step="any" min="-180" max="180" className={`${fieldClass} mt-1`} value={stop.lng} onChange={(event) => setStop({ ...stop, lng: event.target.value })} /></label>
            </div>
            <label className="block text-xs font-bold">Stop type<select className={`${fieldClass} mt-1`} value={stop.type} onChange={(event) => setStop({ ...stop, type: event.target.value })}><option value="fuel">Fuel</option><option value="cafe">Food</option><option value="scenic">Scenic</option><option value="hotel">Stay</option><option value="mechanic">Repair</option></select></label>
            <button type="button" onClick={addStop} className={buttonClass}>Add stop</button>
          </section>
        </>}
        {tab === 'fuel' && <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-bold">Fuel estimate</h2>
          <p className="text-xs text-slate-600">Enter your own figures. Range is a theoretical estimate, not a safety guarantee; actual consumption varies.</p>
          {[['tank', 'Tank capacity (L)'], ['mileage', 'Mileage (km/L)'], ['reserve', 'Reserve to keep (L)'], ['price', 'Fuel price per litre (optional)']].map(([key, label]) => <label key={key} className="block text-xs font-bold">{label}<input type="number" min="0" step="any" className={`${fieldClass} mt-1`} value={fuel[key] ?? ''} onChange={(event) => setTripPlan({ ...tripPlan, fuel: { ...fuel, [key]: event.target.value } })} /></label>)}
          {estimate ? <div className="space-y-1 text-sm"><p>Estimated usable range: {estimate.rangeKm.toFixed(1)} km</p><p>Day fuel: {estimate.liters === null ? 'Enter a day distance first' : `${estimate.liters.toFixed(1)} L`}</p><p>Estimated cost: {estimate.cost === null ? 'Enter a day distance and price' : estimate.cost.toFixed(2)}</p></div> : <p className="text-sm text-slate-600">Enter a positive tank size and mileage, and a reserve smaller than the tank.</p>}
        </section>}
        {tab === 'elevation' && <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><h2 className="mb-2 font-bold text-slate-900">Elevation & weather</h2>Route elevation profiles and route weather forecasts are not available.</section>}
        {tab === 'checklist' && <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-bold">Pre-ride checklist</h2><p className="text-xs text-slate-600">Check each item yourself. Use your motorcycle manufacturer’s specifications.</p>{checks.map((label, index) => <label key={label} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={checklist[index]} onChange={(event) => setChecklist(checklist.map((value, i) => i === index ? event.target.checked : value))} />{label}</label>)}</section>}
        {tab === 'saved' && <section className="space-y-3">
          <div className="flex flex-wrap gap-2"><input ref={fileInput} type="file" accept=".gpx,application/gpx+xml" onChange={importFile} className="hidden" /><button type="button" className={buttonClass} onClick={() => fileInput.current?.click()}><Upload className="inline h-4 w-4" /> Import GPX</button><button type="button" className={buttonClass} onClick={exportFile}><Download className="inline h-4 w-4" /> Export current day GPX</button><button type="button" className={buttonClass} onClick={() => { if (window.confirm('Discard the current unsaved itinerary and start a new trip?')) { setTripPlan(newPlan()); setSelectedLegIndex(0); setChecklist(checks.map(() => false)); setStop({ name: '', lat: '', lng: '', type: 'fuel' }); setTab('itinerary'); clearNotice(); } }}>New trip</button></div>
          <p className="text-xs text-slate-600">GPX exports include the current day’s track, if imported, and its waypoints. Manual plans export waypoints, not a road route.</p>
          <h2 className="font-bold">Saved trips</h2>
          {!savedTrips.length && <p className="text-sm text-slate-600">No saved trips.</p>}
          {savedTrips.map((saved) => <div key={saved.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"><span className="min-w-0 flex-1 truncate text-sm font-bold">{saved.title}</span><button type="button" className={buttonClass} onClick={() => loadSaved(saved)}>Load</button><button type="button" aria-label={`Delete ${saved.title}`} className={buttonClass} onClick={async () => {
            if (!window.confirm(`Delete "${saved.title}"?`)) return;
            clearNotice();
            try {
              const result = await cloudSync.deleteTripPlan(saved.id);
              setSavedTrips((previous) => previous.filter((item) => item.id !== saved.id));
              setMessage(result.storage === 'cloud' ? 'Trip deleted from cloud and this device.' : 'Trip deleted from this device. If a cloud copy exists, it may reappear when connected.');
            } catch (err) {
              console.error('Unable to delete trip:', err);
              setError('Unable to delete the trip. Check device storage and try again.');
            }
          }}><Trash2 className="h-4 w-4" /></button></div>)}
        </section>}
      </main>
      <footer className="bikerwala-safe-bottom flex gap-2 border-t border-slate-200 bg-white p-3">
        <button type="button" disabled={busy} onClick={save} className={buttonClass}><Save className="inline h-4 w-4" /> Save</button>
        <button type="button" disabled={busy} onClick={start} className="flex-1 rounded-xl bg-[#FF5722] px-4 py-3 text-xs font-bold text-white disabled:opacity-50"><Navigation className="mr-1 inline h-4 w-4" /> Start navigation</button>
      </footer>
    </div>
  );
}
