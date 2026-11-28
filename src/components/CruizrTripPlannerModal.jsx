import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, X, MapPin, Compass, Navigation, Fuel, Coffee, Mountain, Bed, Wrench,
  Calendar, Clock, AlertTriangle, CheckCircle2, ChevronRight, Plus,
  Trash2, ArrowUpDown, Share2, Download, Upload, ShieldCheck,
  CloudRain, Wind, Thermometer, Bike, ArrowRight, Sparkles, Copy,
  Check, Save, RefreshCw, Layers, Edit3
} from 'lucide-react';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';
import { cloudSync } from '../services/cloudSync';
import { navigationService } from '../services/navigationService';
import { exportToGPX, downloadGPXFile, parseGPX } from '../utils/gpxParser';
import { soundPlayer } from '../utils/audioAlert';

// Curated high-value stops across regions for 1-tap addition
const QUICK_STOP_SUGGESTIONS = [
  { name: 'Shell V-Power Super-Bunk (24x7)', type: 'fuel', icon: Fuel, area: 'Expressway Highway Oasis' },
  { name: 'HPCL COCO Highway Bunk & Air', type: 'fuel', icon: Fuel, area: 'NH Corridor 24x7' },
  { name: 'IOCL Swagat Biker Fuel Stop', type: 'fuel', icon: Fuel, area: 'Expressway Pitstop' },
  { name: 'Highway CCD & Coffee Oasis', type: 'cafe', icon: Coffee, area: 'NH-48 Food Court' },
  { name: 'Murugan Idli / Dosa Highway Stop', type: 'cafe', icon: Coffee, area: 'GST Road Corridor' },
  { name: 'Hairpin 14 Scenic Sunset Point', type: 'scenic', icon: Mountain, area: 'Ghat Pass Ridge' },
  { name: 'Valley Viewpoint & Waterfalls', type: 'scenic', icon: Mountain, area: 'Western Ghats Ridge' },
  { name: 'Summit Pass Cloud View (2,100m)', type: 'scenic', icon: Mountain, area: 'High Altitude Overlook' },
  { name: 'Biker Friendly Campsite & Resort', type: 'hotel', icon: Bed, area: 'Lakeview Camp Ground' },
  { name: 'Highway Tyre & Puncture Care 24x7', type: 'mechanic', icon: Wrench, area: 'Expressway Toll Gate' }
];

// Curated Iconic Motorcycle Expeditions (Pre-loaded Templates)
const ICONIC_EXPEDITIONS = [
  {
    id: 'template-western-ghats',
    title: 'Western Ghats Monsoon Loop',
    category: 'Multi-Day Tour',
    daysCount: 2,
    totalDistance: '540 km',
    estTime: '11 hrs riding',
    difficulty: 'Moderate • 96 Hairpins',
    description: 'Breathtaking ride through misty coffee plantations, Charmadi Ghat curves, and Kudremukh lush rainforests.',
    routeStyle: 'twisty',
    bikeConfig: { tankLiters: 14, mileageKmpl: 28, reserveLiters: 3 },
    legs: [
      {
        day: 1,
        title: 'Day 1: Base to Sakleshpur & Charmadi Ghat',
        start: { name: 'Bengaluru / Basecamp', lat: 12.9716, lng: 77.5946 },
        destination: { name: 'Mudigere Lake Resort & Camp', lat: 13.1378, lng: 75.6416 },
        distance: '275 km',
        stops: [
          { id: 's1', name: 'Shell Expressway Super-Bunk (Tank Up)', type: 'fuel', lat: 12.9900, lng: 77.3500 },
          { id: 's2', name: 'Swathi Highway Dhaba (Chai & Breakfast)', type: 'cafe', lat: 12.9780, lng: 76.8400 },
          { id: 's3', name: 'Charmadi Ghat Hairpin Viewpoint #7', type: 'scenic', lat: 13.0600, lng: 75.4500 }
        ]
      },
      {
        day: 2,
        title: 'Day 2: Chikmagalur Coffee Peak & Return',
        start: { name: 'Mudigere Lake Resort', lat: 13.1378, lng: 75.6416 },
        destination: { name: 'Bengaluru / Basecamp Return', lat: 12.9716, lng: 77.5946 },
        distance: '265 km',
        stops: [
          { id: 's4', name: 'Mullayanagiri Peak Climb (Highest Peak in KA)', type: 'scenic', lat: 13.3914, lng: 75.7214 },
          { id: 's5', name: 'HPCL Chikmagalur Bypass (Fuel & Chain Check)', type: 'fuel', lat: 13.3100, lng: 75.7800 },
          { id: 's6', name: 'Highway CCD Hassan (Regroup Break)', type: 'cafe', lat: 13.0100, lng: 76.1000 }
        ]
      }
    ]
  },
  {
    id: 'template-nilgiris-hairpins',
    title: 'Nilgiris 70-Hairpin Sprint',
    category: 'Twisty Day Tour',
    daysCount: 1,
    totalDistance: '210 km',
    estTime: '5.5 hrs riding',
    difficulty: 'Advanced • 70 Extreme Hairpins',
    description: 'The legendary Kolli Hills / Valparai ribbon of tarmac. Tight switchbacks, elevation shifts, and tea garden tunnels.',
    routeStyle: 'twisty',
    bikeConfig: { tankLiters: 13, mileageKmpl: 30, reserveLiters: 2.5 },
    legs: [
      {
        day: 1,
        title: 'Day 1: The 70 Hairpin Assault',
        start: { name: 'Salem / Namakkal Highway Hub', lat: 11.2189, lng: 78.1674 },
        destination: { name: 'Arapaleeswarar Temple & Falls Summit', lat: 11.2890, lng: 78.3440 },
        distance: '210 km',
        stops: [
          { id: 's1', name: 'Karavalli Foothills Fuel Pump (Crucial Top Up)', type: 'fuel', lat: 11.2300, lng: 78.2600 },
          { id: 's2', name: 'Hairpin 35 Mid-Ghat Vista Point', type: 'scenic', lat: 11.2580, lng: 78.3050 },
          { id: 's3', name: 'Solakkadu Hilltop Tea Stall', type: 'cafe', lat: 11.2750, lng: 78.3300 },
          { id: 's4', name: 'Agaya Gangai Waterfalls Descent', type: 'scenic', lat: 11.2850, lng: 78.3400 }
        ]
      }
    ]
  },
  {
    id: 'template-ecr-coastal',
    title: 'East Coast Road Coastal Sprint',
    category: 'Scenic Coastal Run',
    daysCount: 1,
    totalDistance: '230 km',
    estTime: '4.5 hrs riding',
    difficulty: 'Easy Cruise • Ocean Breeze',
    description: 'Smooth asphalt hugging the Bay of Bengal coastline, past ancient shore temples and French Quarter promenade.',
    routeStyle: 'scenic',
    bikeConfig: { tankLiters: 15, mileageKmpl: 32, reserveLiters: 3 },
    legs: [
      {
        day: 1,
        title: 'Day 1: Chennai to Pondicherry Beach Cruise',
        start: { name: 'Chennai / Sholinganallur ECR Hub', lat: 12.8996, lng: 80.2279 },
        destination: { name: 'Pondicherry White Town Promenade', lat: 11.9338, lng: 79.8358 },
        distance: '230 km',
        stops: [
          { id: 's1', name: 'Kovalam Beach Surfer Cafe', type: 'cafe', lat: 12.7890, lng: 80.2450 },
          { id: 's2', name: 'Mahabalipuram Shore Temple Overlook', type: 'scenic', lat: 12.6180, lng: 80.1980 },
          { id: 's3', name: 'Marakkanam Salt Pans Salt Breeze', type: 'scenic', lat: 12.1950, lng: 79.9400 }
        ]
      }
    ]
  },
  {
    id: 'template-kanyakumari-odyssey',
    title: 'Kanyakumari Southern Tip Odyssey',
    category: 'Endurance Expedition',
    daysCount: 3,
    totalDistance: '620 km',
    estTime: '13 hrs riding',
    difficulty: 'Long Distance Endurance',
    description: 'Ride to where 3 oceans meet at the southern tip of India, cross the Pamban Sea Bridge, and visit Dhanushkodi ghost town.',
    routeStyle: 'highway',
    bikeConfig: { tankLiters: 15, mileageKmpl: 28, reserveLiters: 3 },
    legs: [
      {
        day: 1,
        title: 'Day 1: Madurai to Cape Comorin',
        start: { name: 'Madurai Ring Road', lat: 9.9252, lng: 78.1198 },
        destination: { name: 'Kanyakumari Sunset Point', lat: 8.0883, lng: 77.5385 },
        distance: '245 km',
        stops: [
          { id: 's1', name: 'Tirunelveli Halwa & Biker Fuel Stop', type: 'fuel', lat: 8.7139, lng: 77.7567 },
          { id: 's2', name: 'Muppandal Giant Wind Turbine Pass', type: 'scenic', lat: 8.2700, lng: 77.5500 }
        ]
      },
      {
        day: 2,
        title: 'Day 2: Coastal Highway to Rameswaram',
        start: { name: 'Kanyakumari Sunrise Point', lat: 8.0780, lng: 77.5550 },
        destination: { name: 'Rameswaram Island & Pamban', lat: 9.2876, lng: 79.3129 },
        distance: '260 km',
        stops: [
          { id: 's3', name: 'Tuticorin Port Highway Dhaba', type: 'cafe', lat: 8.7642, lng: 78.1348 },
          { id: 's4', name: 'Sayalkudi Coastal Fuel Super-Bunk', type: 'fuel', lat: 9.1900, lng: 78.4800 }
        ]
      },
      {
        day: 3,
        title: 'Day 3: Dhanushkodi End of India & Pamban Bridge',
        start: { name: 'Rameswaram Island', lat: 9.2876, lng: 79.3129 },
        destination: { name: 'Dhanushkodi Ocean Ridge Return', lat: 9.1764, lng: 79.4184 },
        distance: '115 km',
        stops: [
          { id: 's5', name: 'Pamban Sea Bridge Railway Overlook', type: 'scenic', lat: 9.2780, lng: 79.2050 },
          { id: 's6', name: 'Arichal Munai (Land End & 2 Oceans Meet)', type: 'scenic', lat: 9.1550, lng: 79.4300 }
        ]
      }
    ]
  }
];

// Standard Motorcycle T-CLOCS & Packing Checklist items
const INITIAL_CHECKLIST = [
  // T - Tires
  { id: 't1', category: 'T-CLOCS', label: 'Tires: Cold PSI set (Front: 28-32, Rear: 32-36)', done: true },
  { id: 't2', category: 'T-CLOCS', label: 'Tires: Inspect tread depth & check for embedded nails/cuts', done: false },
  // C - Controls
  { id: 'c1', category: 'T-CLOCS', label: 'Controls: Clutch cable free play (2-3mm) & smooth throttle return', done: true },
  { id: 'c2', category: 'T-CLOCS', label: 'Controls: Front & rear brake bite + brake lever reach', done: true },
  // L - Lights
  { id: 'l1', category: 'T-CLOCS', label: 'Lights: High/Low beam, tail light, brake light switch & all 4 indicators', done: true },
  // O - Oil & Fluids
  { id: 'o1', category: 'T-CLOCS', label: 'Oil: Engine oil level via sight glass/dipstick (Clean & between marks)', done: false },
  { id: 'o2', category: 'T-CLOCS', label: 'Fluids: Brake fluid reservoirs full & clear + coolant expansion tank', done: false },
  // C - Chassis & Chain
  { id: 'ch1', category: 'T-CLOCS', label: 'Chain: Cleaned, lubed & tension inspected (25-30mm slack)', done: false },
  { id: 'ch2', category: 'T-CLOCS', label: 'Fasteners: Mirrors tight, wheel axle nuts & handlebar clamps checked', done: true },
  // S - Stands
  { id: 's1', category: 'T-CLOCS', label: 'Stands: Side stand spring tension & automatic engine cut-off sensor', done: true },
  // Gear & Safety Packing
  { id: 'g1', category: 'Gear & Spares', label: 'ECE / DOT certified helmet with scratch-free visor & pinlock', done: true },
  { id: 'g2', category: 'Gear & Spares', label: 'Armoured riding jacket, pants & full-gauntlet gloves', done: true },
  { id: 'g3', category: 'Gear & Spares', label: 'Waterproof rain gear & boot covers (or waterproof liners)', done: false },
  { id: 'g4', category: 'Gear & Spares', label: 'Compact tyre puncture kit + portable USB electric inflator', done: false },
  { id: 'g5', category: 'Gear & Spares', label: 'Motorcycle tool roll (Allen keys, 10/12/14mm spanners, zip ties, tape)', done: false },
  { id: 'g6', category: 'Gear & Spares', label: 'Rider First Aid kit (Bandages, antiseptic, ORS hydration sachets)', done: false },
  { id: 'g7', category: 'Gear & Spares', label: 'Documents: Driving License, RC, Insurance, PUC (In DigiLocker)', done: true }
];

export default function CruizrTripPlannerModal({
  isOpen,
  onClose,
  myLocation,
  onApplyTripToNavigation,
  onStartActiveRide
}) {
  // Navigation Tabs: 'itinerary', 'fuel', 'elevation', 'checklist', 'templates'
  const [activeTab, setActiveTab] = useState('itinerary');

  // Active Trip Plan State
  const [tripPlan, setTripPlan] = useState(() => {
    return {
      id: `trip-${Date.now()}`,
      title: 'Western Ghats Monsoon Loop',
      category: 'Multi-Day Tour',
      daysCount: 2,
      totalDistance: '540 km',
      estTime: '11 hrs',
      routeStyle: 'twisty', // 'twisty', 'highway', 'scenic', 'adventure'
      startDate: new Date().toISOString().split('T')[0],
      bikeConfig: {
        tankLiters: 14,
        mileageKmpl: 28,
        reserveLiters: 3
      },
      legs: [
        {
          day: 1,
          title: 'Day 1: Basecamp to Sakleshpur & Ghat Pass',
          start: { name: 'Current Location / Basecamp', lat: myLocation?.lat || 12.9716, lng: myLocation?.lng || 77.5946 },
          destination: { name: 'Mudigere Lake Resort & Camp', lat: 13.1378, lng: 75.6416 },
          distance: '275 km',
          stops: [
            { id: 's1', name: 'Shell Expressway Super-Bunk (Tank Up)', type: 'fuel', lat: 12.9900, lng: 77.3500 },
            { id: 's2', name: 'Swathi Highway Dhaba (Chai & Breakfast)', type: 'cafe', lat: 12.9780, lng: 76.8400 },
            { id: 's3', name: 'Charmadi Ghat Hairpin Viewpoint #7', type: 'scenic', lat: 13.0600, lng: 75.4500 }
          ]
        },
        {
          day: 2,
          title: 'Day 2: Chikmagalur Coffee Peak & Return',
          start: { name: 'Mudigere Lake Resort', lat: 13.1378, lng: 75.6416 },
          destination: { name: 'Basecamp Return', lat: myLocation?.lat || 12.9716, lng: myLocation?.lng || 77.5946 },
          distance: '265 km',
          stops: [
            { id: 's4', name: 'Mullayanagiri Peak Summit (1,930m)', type: 'scenic', lat: 13.3914, lng: 75.7214 },
            { id: 's5', name: 'HPCL Chikmagalur Bypass (Fuel & Chain)', type: 'fuel', lat: 13.3100, lng: 75.7800 }
          ]
        }
      ]
    };
  });

  // Selected Day Leg in Itinerary tab
  const [selectedLegIndex, setSelectedLegIndex] = useState(0);

  // Stop addition inputs
  const [newStopName, setNewStopName] = useState('');
  const [newStopType, setNewStopType] = useState('fuel');
  const [isAddingCustomStop, setIsAddingCustomStop] = useState(false);

  // Checklists state
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  // Cloud saved trips list
  const [savedTrips, setSavedTrips] = useState([]);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const fileInputRef = useRef(null);

  // Load Saved Trips on open
  useEffect(() => {
    if (isOpen) {
      cloudSync.fetchTripPlans().then((plans) => {
        if (plans && plans.length > 0) {
          setSavedTrips(plans);
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Active leg
  const currentLeg = tripPlan.legs[selectedLegIndex] || tripPlan.legs[0];

  // Calculations for Fuel & Range Guard
  const tankCapacity = Number(tripPlan.bikeConfig?.tankLiters) || 14;
  const mileage = Number(tripPlan.bikeConfig?.mileageKmpl) || 28;
  const reserveBuffer = Number(tripPlan.bikeConfig?.reserveLiters) || 3;
  const totalUsableFuel = Math.max(0, tankCapacity - reserveBuffer);
  const safeRangeKm = Math.round(totalUsableFuel * mileage); // e.g. (14 - 3) * 28 = 308 km

  // Total trip distance estimate
  const totalEstDistance = tripPlan.legs.reduce((acc, leg) => {
    const val = parseInt(leg.distance || '200', 10);
    return acc + (isNaN(val) ? 200 : val);
  }, 0);

  const totalFuelNeededLiters = (totalEstDistance / mileage).toFixed(1);
  const estimatedFuelCost = Math.round(totalFuelNeededLiters * 103); // approx ₹103/L petrol

  // Checklist Progress
  const totalChecklistItems = checklist.length;
  const completedChecklistItems = checklist.filter((item) => item.done).length;
  const checklistPercent = Math.round((completedChecklistItems / totalChecklistItems) * 100);

  // Handler: Add Stop to Current Leg
  const handleAddStopToLeg = (stopObj) => {
    const stopToAdd = {
      id: `stop-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: stopObj.name,
      type: stopObj.type || 'fuel',
      lat: stopObj.lat || (myLocation?.lat ? myLocation.lat + 0.05 : 12.98),
      lng: stopObj.lng || (myLocation?.lng ? myLocation.lng + 0.05 : 77.60)
    };

    setTripPlan((prev) => {
      const updatedLegs = [...prev.legs];
      const leg = { ...updatedLegs[selectedLegIndex] };
      leg.stops = [...(leg.stops || []), stopToAdd];
      updatedLegs[selectedLegIndex] = leg;
      return { ...prev, legs: updatedLegs };
    });

    setNewStopName('');
    setIsAddingCustomStop(false);
    soundPlayer.speak(`Added stop: ${stopToAdd.name}`);
  };

  // Handler: Remove Stop from Leg
  const handleRemoveStop = (stopId) => {
    setTripPlan((prev) => {
      const updatedLegs = [...prev.legs];
      const leg = { ...updatedLegs[selectedLegIndex] };
      leg.stops = leg.stops.filter((s) => s.id !== stopId);
      updatedLegs[selectedLegIndex] = leg;
      return { ...prev, legs: updatedLegs };
    });
  };

  // Handler: Reorder Stops
  const handleMoveStop = (idx, direction) => {
    setTripPlan((prev) => {
      const updatedLegs = [...prev.legs];
      const leg = { ...updatedLegs[selectedLegIndex] };
      const stops = [...leg.stops];
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= stops.length) return prev;
      const temp = stops[idx];
      stops[idx] = stops[targetIdx];
      stops[targetIdx] = temp;
      leg.stops = stops;
      updatedLegs[selectedLegIndex] = leg;
      return { ...prev, legs: updatedLegs };
    });
  };

  // Handler: Add a New Day / Leg
  const handleAddNewLeg = () => {
    const newDayNum = tripPlan.legs.length + 1;
    const lastLeg = tripPlan.legs[tripPlan.legs.length - 1];
    const newLeg = {
      day: newDayNum,
      title: `Day ${newDayNum}: Tour Leg & Next Destination`,
      start: lastLeg ? { ...lastLeg.destination } : { name: 'Basecamp', lat: 12.9716, lng: 77.5946 },
      destination: { name: `Destination Point ${newDayNum}`, lat: 12.5000, lng: 77.0000 },
      distance: '220 km',
      stops: [
        { id: `s-${Date.now()}-1`, name: 'Highway Fuel Oasis (Top Up)', type: 'fuel', lat: 12.7000, lng: 77.3000 }
      ]
    };

    setTripPlan((prev) => ({
      ...prev,
      daysCount: newDayNum,
      legs: [...prev.legs, newLeg]
    }));
    setSelectedLegIndex(newDayNum - 1);
    soundPlayer.speak(`Added Day ${newDayNum} leg to trip`);
  };

  // Handler: Save to Cloud
  const handleSaveToCloud = async () => {
    setIsSavingCloud(true);
    try {
      const res = await cloudSync.saveTripPlan(tripPlan);
      if (res.success) {
        setSaveSuccessMsg('Trip saved to Cloud!');
        soundPlayer.speak('Trip saved to cloud');
        const refreshed = await cloudSync.fetchTripPlans();
        setSavedTrips(refreshed);
        setTimeout(() => setSaveSuccessMsg(''), 3000);
      }
    } catch (e) {
      console.warn('Save error:', e);
    } finally {
      setIsSavingCloud(false);
    }
  };

  // Handler: Load an Iconic Expedition Template
  const handleLoadTemplate = (template) => {
    setTripPlan({
      ...template,
      id: `trip-${Date.now()}`,
      createdAt: Date.now()
    });
    setSelectedLegIndex(0);
    setActiveTab('itinerary');
    soundPlayer.speak(`Loaded ${template.title}`);
  };

  // Handler: Export to GPX
  const handleExportGPX = () => {
    const allPoints = [];
    tripPlan.legs.forEach((leg) => {
      if (leg.start?.lat) allPoints.push({ lat: leg.start.lat, lng: leg.start.lng, time: Date.now() });
      (leg.stops || []).forEach((st) => {
        if (st.lat) allPoints.push({ lat: st.lat, lng: st.lng, time: Date.now() });
      });
      if (leg.destination?.lat) allPoints.push({ lat: leg.destination.lat, lng: leg.destination.lng, time: Date.now() });
    });

    const gpxString = exportToGPX(tripPlan.title, allPoints);
    const cleanFileName = tripPlan.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
    downloadGPXFile(`${cleanFileName}.gpx`, gpxString);
    soundPlayer.speak('Exported GPX file');
  };

  // Handler: Import GPX File
  const handleImportGPX = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        if (typeof text === 'string') {
          const parsed = parseGPX(text);
          if (parsed.trackPoints && parsed.trackPoints.length > 0) {
            const firstPt = parsed.trackPoints[0];
            const lastPt = parsed.trackPoints[parsed.trackPoints.length - 1];
            const importedLeg = {
              day: 1,
              title: `Imported Track: ${file.name.replace('.gpx', '')}`,
              start: { name: 'GPX Track Origin', lat: firstPt.lat, lng: firstPt.lng },
              destination: { name: 'GPX Track End', lat: lastPt.lat, lng: lastPt.lng },
              distance: `${Math.round(parsed.trackPoints.length * 0.1)} km`,
              stops: (parsed.waypoints || []).map((wp, i) => ({
                id: `wp-${i}`,
                name: wp.name,
                type: 'scenic',
                lat: wp.lat,
                lng: wp.lng
              }))
            };

            setTripPlan((prev) => ({
              ...prev,
              title: file.name.replace('.gpx', ''),
              daysCount: 1,
              legs: [importedLeg]
            }));
            setActiveTab('itinerary');
            soundPlayer.speak('GPX track loaded into Trip Planner');
          } else {
            alert('No valid GPS coordinates found in this GPX file.');
          }
        }
      } catch (err) {
        console.error('GPX parse error:', err);
        alert('Could not parse GPX file.');
      }
    };
    reader.readAsText(file);
  };

  // Handler: Share Trip Summary on WhatsApp or Clipboard
  const handleShareTrip = () => {
    let summary = `🏍️ *CRUIZR TRIP ITINERARY: ${tripPlan.title}*\n`;
    summary += `📅 Duration: ${tripPlan.daysCount} Days | 📍 Total Est: ~${totalEstDistance} km\n`;
    summary += `🛣️ Route Style: ${tripPlan.routeStyle.toUpperCase()} | ⛽ Safe Range: ${safeRangeKm} km\n\n`;

    tripPlan.legs.forEach((leg) => {
      summary += `*${leg.title}* (~${leg.distance})\n`;
      summary += `🚩 Depart: ${leg.start?.name || 'Base'}\n`;
      if (leg.stops && leg.stops.length > 0) {
        leg.stops.forEach((st, idx) => {
          const emoji = st.type === 'fuel' ? '⛽' : st.type === 'cafe' ? '☕' : st.type === 'hotel' ? '🏨' : '📸';
          summary += `  ${emoji} Stop ${idx + 1}: ${st.name}\n`;
        });
      }
      summary += `🏁 Destination: ${leg.destination?.name || 'Day End'}\n\n`;
    });

    summary += `📲 Join this tour live on Cruizr App: ${window.location.origin}`;

    if (navigator.share) {
      navigator.share({
        title: tripPlan.title,
        text: summary
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(summary);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      soundPlayer.speak('Trip itinerary copied to clipboard');
    }
  };

  // Handler: Launch Trip in Live Navigation
  const handleStartTourNow = () => {
    if (!currentLeg || !currentLeg.destination) return;

    soundPlayer.speak(`Launching ${tripPlan.title}. Starting Day ${currentLeg.day} route.`);

    // 1. Calculate & load turn-by-turn route
    if (onApplyTripToNavigation) {
      onApplyTripToNavigation({
        destination: currentLeg.destination,
        stops: currentLeg.stops || [],
        title: `${tripPlan.title} - ${currentLeg.title}`,
        routeStyle: tripPlan.routeStyle
      });
    }

    // 2. Start active ride if handler supplied
    if (onStartActiveRide) {
      onStartActiveRide({
        name: `${tripPlan.title} (Day ${currentLeg.day})`,
        destination: currentLeg.destination.name,
        type: 'convoy'
      });
    }

    onClose();
  };

  // Stop type helper
  const getStopBadge = (type) => {
    switch (type) {
      case 'fuel':
        return { label: 'Fuel Pump', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Fuel };
      case 'cafe':
        return { label: 'Pit Stop / Food', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Coffee };
      case 'scenic':
        return { label: 'Scenic Viewpoint', color: 'bg-blue-50 text-sky-700 border-blue-200', icon: Mountain };
      case 'hotel':
        return { label: 'Night Halt / Stay', color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Bed };
      case 'mechanic':
        return { label: 'Workshop / Tyres', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: Wrench };
      default:
        return { label: 'Waypoint', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: MapPin };
    }
  };

  return (
    <div className="fixed inset-0 z-[700] bg-[#F8FAFC] flex flex-col font-sans select-none animate-in slide-in-from-right duration-200 overflow-hidden">
      
      {/* 1. Cruizr Top Navigation Header (Matching CruizrRideDetailsModal & CruizrHeaderHUD) */}
      <div className="h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-800 transition active:scale-95"
          title="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center max-w-[200px] sm:max-w-xs">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={tripPlan.title}
              onChange={(e) => setTripPlan((prev) => ({ ...prev, title: e.target.value }))}
              className="text-sm font-black text-slate-900 tracking-tight text-center bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#FF5722] focus:outline-none transition max-w-[180px] truncate"
            />
            <Edit3 className="w-3 h-3 text-slate-400" />
          </div>
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
            {tripPlan.daysCount} {tripPlan.daysCount === 1 ? 'Day' : 'Days'} &bull; ~{totalEstDistance} km
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Cloud Save Button */}
          <button
            onClick={handleSaveToCloud}
            disabled={isSavingCloud}
            className="w-9 h-9 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition active:scale-95"
            title="Save to Cloud"
          >
            <Save className={`w-4 h-4 ${isSavingCloud ? 'animate-spin text-[#FF5722]' : ''}`} />
          </button>

          {/* Share Itinerary */}
          <button
            onClick={handleShareTrip}
            className="w-9 h-9 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition active:scale-95"
            title="Share Itinerary"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. Cruizr Segmented Control Navigation Tabs */}
      <div className="bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200/80 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'itinerary'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>Itinerary</span>
          </button>

          <button
            onClick={() => setActiveTab('fuel')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'fuel'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Fuel className="w-3.5 h-3.5 text-amber-500" />
            <span>Fuel Guard</span>
          </button>

          <button
            onClick={() => setActiveTab('elevation')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'elevation'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Mountain className="w-3.5 h-3.5 text-sky-600" />
            <span>Elevation</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'checklist'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>T-CLOCS ({checklistPercent}%)</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'templates'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>Iconic Tours</span>
          </button>
        </div>
      </div>

      {/* Cloud Save Notification Toast */}
      {saveSuccessMsg && (
        <div className="bg-emerald-500 text-white text-xs font-bold px-4 py-2 flex items-center justify-center gap-2 animate-in slide-in-from-top duration-150">
          <CheckCircle2 className="w-4 h-4" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* 3. Main Scrollable Content Canvas (Cruizr light theme max-w-md mx-auto) */}
      <div className="flex-1 overflow-y-auto p-4 max-w-md mx-auto w-full space-y-4 pb-24">
        
        {/* TAB 1: ITINERARY & STOPS */}
        {activeTab === 'itinerary' && (
          <div className="space-y-4">
            
            {/* Days Pill Selector & Add Day Button */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {tripPlan.legs.map((leg, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedLegIndex(idx)}
                    className={`px-3.5 py-1.5 rounded-2xl text-xs font-black transition active:scale-95 ${
                      selectedLegIndex === idx
                        ? 'bg-[#FF5722] text-white shadow-sm shadow-orange-500/20'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>Day {leg.day}</span>
                    <span className="text-[10px] ml-1 opacity-80">({leg.distance || '200 km'})</span>
                  </button>
                ))}
              </div>

              <button
                onClick={handleAddNewLeg}
                className="px-3 py-1.5 rounded-2xl bg-orange-50 hover:bg-orange-100 text-[#FF5722] border border-orange-200 text-xs font-black flex items-center gap-1 transition active:scale-95 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Day</span>
              </button>
            </div>

            {/* Current Day Leg Overview Card */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    STAGE OVERVIEW
                  </span>
                  <input
                    type="text"
                    value={currentLeg.title}
                    onChange={(e) => {
                      const updatedLegs = [...tripPlan.legs];
                      updatedLegs[selectedLegIndex].title = e.target.value;
                      setTripPlan((prev) => ({ ...prev, legs: updatedLegs }));
                    }}
                    className="w-full text-sm font-bold text-slate-900 bg-transparent focus:outline-none border-b border-transparent focus:border-[#FF5722] transition mt-0.5"
                  />
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-black text-[#FF5722] block font-mono">
                    {currentLeg.distance || '~250 km'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">EST. STAGE</span>
                </div>
              </div>

              {/* Cruizr Route Style Toggle matching CruizrRouteOptionsSheet */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                  ROUTING PROFILE
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'twisty', label: '🏍️ Twisty', desc: 'Curves & Ghats' },
                    { id: 'highway', label: '⚡ Highway', desc: 'Fast Corridor' },
                    { id: 'adventure', label: '🏔️ Adventure', desc: 'Scenic Trails' }
                  ].map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setTripPlan((prev) => ({ ...prev, routeStyle: style.id }))}
                      className={`p-2 rounded-2xl border text-left transition select-none ${
                        tripPlan.routeStyle === style.id
                          ? 'bg-orange-50 border-[#FF5722] text-[#FF5722]'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <p className="text-xs font-black">{style.label}</p>
                      <p className="text-[9px] text-slate-500 font-medium">{style.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cruizr Timeline: Waypoints & Stops Card */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  DAY {currentLeg.day} ROUTE ITINERARY
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  {currentLeg.stops?.length || 0} Pit Stops Planned
                </span>
              </div>

              {/* Departure Node */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xs border border-emerald-200">
                    A
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{currentLeg.start?.name || 'Base Departure'}</h5>
                    <p className="text-[10px] text-slate-500 font-medium">Stage Start & Squad Rollout</p>
                  </div>
                </div>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black border border-emerald-200 uppercase tracking-wider">
                  Start
                </span>
              </div>

              {/* Intermediate Waypoint Cards */}
              {(currentLeg.stops || []).map((stop, sIdx) => {
                const badge = getStopBadge(stop.type);
                const IconComp = badge.icon;
                return (
                  <div
                    key={stop.id}
                    className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-sm flex items-center justify-between group hover:border-slate-300 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700">
                        <IconComp className="w-4 h-4 text-[#FF5722]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h5 className="text-xs font-bold text-slate-900">{stop.name}</h5>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded-full border font-bold ${badge.color}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-medium">Stop #{sIdx + 1} &bull; Pit Stop</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleMoveStop(sIdx, -1)}
                        disabled={sIdx === 0}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 disabled:opacity-20 transition"
                        title="Move Up"
                      >
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleRemoveStop(stop.id)}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600 transition"
                        title="Remove Stop"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Arrival / Destination Node */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center font-black text-xs border border-rose-200">
                    B
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{currentLeg.destination?.name || 'Destination'}</h5>
                    <p className="text-[10px] text-slate-500 font-medium">Day {currentLeg.day} Final Halt / Camp</p>
                  </div>
                </div>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-black border border-rose-200 uppercase tracking-wider">
                  Halt
                </span>
              </div>
            </div>

            {/* Quick 1-Tap Pitstop Recommendations */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  1-TAP ADD PIT STOP
                </span>
                <button
                  onClick={() => setIsAddingCustomStop(!isAddingCustomStop)}
                  className="text-xs text-[#FF5722] hover:underline font-bold"
                >
                  {isAddingCustomStop ? 'Close Form' : '+ Custom Waypoint'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {QUICK_STOP_SUGGESTIONS.slice(0, 4).map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAddStopToLeg(s)}
                    className="p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-200/80 text-left flex items-center gap-2.5 transition"
                  >
                    <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#FF5722] shrink-0">
                      <s.icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="truncate">
                      <p className="text-[11px] font-bold text-slate-900 truncate">{s.name}</p>
                      <p className="text-[9px] text-slate-500 truncate">{s.area}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Custom Waypoint Input Drawer */}
              {isAddingCustomStop && (
                <div className="pt-2 border-t border-slate-100 flex flex-col gap-2 animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Highway CCD, Shell Bunk, Sunset Point..."
                      value={newStopName}
                      onChange={(e) => setNewStopName(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF5722]"
                    />
                    <select
                      value={newStopType}
                      onChange={(e) => setNewStopType(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-2xl px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                    >
                      <option value="fuel">⛽ Fuel</option>
                      <option value="cafe">☕ Food/Chai</option>
                      <option value="scenic">📸 Scenic</option>
                      <option value="hotel">🏨 Hotel</option>
                      <option value="mechanic">🔧 Repair</option>
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      if (!newStopName.trim()) return;
                      handleAddStopToLeg({ name: newStopName.trim(), type: newStopType });
                    }}
                    className="w-full py-2.5 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white font-black text-xs shadow-md shadow-orange-500/20 active:scale-95 transition"
                  >
                    Add This Stop to Day {currentLeg.day}
                  </button>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: FUEL & RANGE GUARD */}
        {activeTab === 'fuel' && (
          <div className="space-y-4">
            
            {/* Range Banner */}
            <div className="bg-gradient-to-br from-orange-50 via-white to-amber-50 rounded-3xl p-4 border border-orange-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600">
                    <Fuel className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Motorcycle Range Guard</h4>
                    <p className="text-[11px] text-slate-500 font-medium">Automatic fuel alerts for long highway runs</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xl font-black text-slate-900 font-mono">{safeRangeKm} km</span>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Safe Range</p>
                </div>
              </div>

              {/* Bike Tank & Mileage Configuration */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
                <div className="bg-white rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[9px] font-black uppercase text-slate-400 block mb-0.5">Tank Size</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={tankCapacity}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 10;
                        setTripPlan((prev) => ({
                          ...prev,
                          bikeConfig: { ...prev.bikeConfig, tankLiters: val }
                        }));
                      }}
                      className="w-12 bg-transparent font-mono font-black text-sm text-slate-900 focus:outline-none"
                    />
                    <span className="text-xs text-slate-500 font-bold">L</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[9px] font-black uppercase text-slate-400 block mb-0.5">Mileage</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={mileage}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 20;
                        setTripPlan((prev) => ({
                          ...prev,
                          bikeConfig: { ...prev.bikeConfig, mileageKmpl: val }
                        }));
                      }}
                      className="w-12 bg-transparent font-mono font-black text-sm text-slate-900 focus:outline-none"
                    />
                    <span className="text-xs text-slate-500 font-bold">km/L</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[9px] font-black uppercase text-slate-400 block mb-0.5">Reserve</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={reserveBuffer}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 2;
                        setTripPlan((prev) => ({
                          ...prev,
                          bikeConfig: { ...prev.bikeConfig, reserveLiters: val }
                        }));
                      }}
                      className="w-12 bg-transparent font-mono font-black text-sm text-slate-900 focus:outline-none"
                    />
                    <span className="text-xs text-slate-500 font-bold">L</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tour Fuel Expense Card */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                TOUR FUEL ESTIMATES
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Estimated Fuel</span>
                  <p className="text-lg font-black text-slate-900 font-mono mt-0.5">
                    ~{totalFuelNeededLiters} <span className="text-xs text-slate-500">Liters</span>
                  </p>
                  <p className="text-[10px] text-slate-400">Total for ~{totalEstDistance} km</p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Estimated Cost</span>
                  <p className="text-lg font-black text-emerald-600 font-mono mt-0.5">
                    ₹{estimatedFuelCost}
                  </p>
                  <p className="text-[10px] text-slate-400">@ approx ₹103/L</p>
                </div>
              </div>

              {/* Highway Pit Stop Advisory */}
              <div className="rounded-2xl p-3.5 bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed font-medium">
                  <strong>Cruizr Fuel Tip:</strong> Refuel every <strong>{Math.round(safeRangeKm * 0.75)} km</strong> on ghat corridors (Charmadi, Nilgiris, Kolli Hills) where pumps are sparse after 7:00 PM.
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: ELEVATION & WEATHER */}
        {activeTab === 'elevation' && (
          <div className="space-y-4">
            
            {/* Visual Elevation Curve */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    ALTITUDE PROFILE
                  </span>
                  <h4 className="text-sm font-black text-slate-900">Western Ghats Mountain Pass</h4>
                </div>
                <div className="text-right">
                  <span className="text-sm font-black text-sky-600 font-mono">Peak: 1,930 m</span>
                  <p className="text-[10px] text-slate-400 font-bold">Mullayanagiri</p>
                </div>
              </div>

              {/* Styled SVG Chart */}
              <div className="h-32 w-full bg-slate-50 rounded-2xl p-2 relative overflow-hidden flex items-end border border-slate-200">
                <svg className="w-full h-full" viewBox="0 0 500 120" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="cruizrElevationGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FF5722" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#FF5722" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0,110 Q 80,100 150,70 T 260,30 T 360,15 T 440,50 L 500,90 L 500,120 L 0,120 Z"
                    fill="url(#cruizrElevationGrad)"
                  />
                  <path
                    d="M 0,110 Q 80,100 150,70 T 260,30 T 360,15 T 440,50 L 500,90"
                    fill="none"
                    stroke="#FF5722"
                    strokeWidth="3"
                  />
                  {/* Summit Marker */}
                  <circle cx="360" cy="15" r="4.5" fill="#FF5722" />
                  <text x="365" y="20" fill="#FF5722" fontSize="10" fontWeight="bold">Summit 1,930m</text>
                  <circle cx="150" cy="70" r="3.5" fill="#0284C7" />
                  <text x="155" y="75" fill="#0284C7" fontSize="9" fontWeight="bold">Ghat Foothills</text>
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Total Ascent</span>
                  <p className="font-black text-slate-900 font-mono mt-0.5">+2,480 m</p>
                </div>
                <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Max Gradient</span>
                  <p className="font-black text-amber-600 font-mono mt-0.5">14.2%</p>
                </div>
                <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Hairpins</span>
                  <p className="font-black text-[#FF5722] font-mono mt-0.5">96 Bends</p>
                </div>
              </div>
            </div>

            {/* Weather Advisory Card */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                LIVE ROUTE WEATHER FORECAST
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Basecamp</span>
                    <Thermometer className="w-4 h-4 text-amber-500" />
                  </div>
                  <p className="text-xl font-black text-slate-900 mt-1">26°C</p>
                  <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                    <Wind className="w-3 h-3" /> 14 km/h &bull; Dry asphalt
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Mountain Summit</span>
                    <CloudRain className="w-4 h-4 text-sky-600" />
                  </div>
                  <p className="text-xl font-black text-sky-700 mt-1">17°C</p>
                  <p className="text-[10px] text-sky-700 font-bold flex items-center gap-1 mt-0.5">
                    <span>Misty &bull; Rain gear advised</span>
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: T-CLOCS & PACKING CHECKLIST */}
        {activeTab === 'checklist' && (
          <div className="space-y-4">
            
            {/* Checklist Header Card */}
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                  SAFETY INSPECTION
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  T-CLOCS Pre-Ride Checks
                </h4>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {completedChecklistItems} of {totalChecklistItems} items inspected
                </p>
              </div>

              <div className="w-12 h-12 rounded-full bg-slate-50 border-2 border-slate-200 flex items-center justify-center font-black text-xs text-slate-900 relative">
                <span className="text-[#FF5722]">{checklistPercent}%</span>
              </div>
            </div>

            {/* Checklist Items */}
            <div className="space-y-3">
              {['T-CLOCS', 'Gear & Spares'].map((category) => (
                <div key={category} className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-1">
                    {category} CHECKS
                  </span>
                  {checklist
                    .filter((item) => item.category === category)
                    .map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setChecklist((prev) =>
                            prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                          );
                        }}
                        className={`cursor-pointer rounded-2xl p-3 border transition flex items-center gap-3 select-none active:scale-[0.99] ${
                          item.done
                            ? 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center transition shrink-0 ${
                            item.done
                              ? 'bg-emerald-500 text-white font-bold'
                              : 'border-2 border-slate-300'
                          }`}
                        >
                          {item.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className={`text-xs font-bold leading-tight ${item.done ? 'line-through text-slate-400' : ''}`}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 5: ICONIC EXPEDITIONS & CLOUD TRIPS */}
        {activeTab === 'templates' && (
          <div className="space-y-4">
            
            {/* GPX Utility Bar */}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportGPX}
                accept=".gpx,application/gpx+xml"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-black text-slate-800 flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
              >
                <Upload className="w-3.5 h-3.5 text-[#FF5722]" />
                <span>Import GPX</span>
              </button>

              <button
                onClick={handleExportGPX}
                className="py-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-black text-slate-800 flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export GPX</span>
              </button>
            </div>

            {/* Curated Expeditions */}
            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                CURATED MOTORCYCLE EXPEDITIONS
              </span>

              {ICONIC_EXPEDITIONS.map((exp) => (
                <div
                  key={exp.id}
                  className="bg-white hover:bg-slate-50/80 rounded-3xl p-4 border border-slate-200/90 shadow-sm space-y-2.5 transition group"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="text-sm font-black text-slate-900 group-hover:text-[#FF5722] transition">
                        {exp.title}
                      </h5>
                      <p className="text-[11px] text-slate-500 font-medium">{exp.category} &bull; {exp.difficulty}</p>
                    </div>

                    <button
                      onClick={() => handleLoadTemplate(exp)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#FF5722] hover:bg-[#F4511E] active:scale-95 text-white font-black text-xs transition flex items-center gap-1 shadow-sm shadow-orange-500/20"
                    >
                      <span>Load</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed font-normal">{exp.description}</p>

                  <div className="flex items-center gap-3 pt-1 text-[11px] font-mono font-bold text-slate-500">
                    <span>📍 {exp.totalDistance}</span>
                    <span>⏱️ {exp.estTime}</span>
                    <span>🗓️ {exp.daysCount} Days</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Saved Cloud Trips */}
            {savedTrips.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                  MY SAVED TOURS ({savedTrips.length})
                </span>

                {savedTrips.map((st) => (
                  <div
                    key={st.id}
                    className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex items-center justify-between"
                  >
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">{st.title}</h5>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {st.daysCount} Days &bull; ~{st.totalDistance || '250 km'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleLoadTemplate(st)}
                        className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition"
                      >
                        Load
                      </button>
                      <button
                        onClick={async () => {
                          await cloudSync.deleteTripPlan(st.id);
                          setSavedTrips((prev) => prev.filter((p) => p.id !== st.id));
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

      </div>

      {/* 4. Cruizr Fixed Bottom Action Bar (Matching CruizrRideDetailsModal) */}
      <div className="bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-3 shadow-lg shrink-0">
        <div className="hidden xs:block max-w-[150px]">
          <span className="text-[9px] text-slate-400 uppercase font-black tracking-wider block">Ready to Ride</span>
          <span className="text-xs font-black text-slate-900 truncate block">
            {tripPlan.title}
          </span>
        </div>

        <div className="flex items-center gap-2 w-full xs:w-auto justify-end">
          <button
            onClick={handleSaveToCloud}
            className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold text-xs transition flex items-center gap-1.5"
          >
            <Save className="w-4 h-4 text-[#FF5722]" />
            <span>Save</span>
          </button>

          <button
            onClick={handleStartTourNow}
            className="flex-1 xs:flex-none px-6 py-3.5 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] active:scale-[0.98] text-white font-black text-xs sm:text-sm tracking-wide shadow-md shadow-orange-500/25 transition flex items-center justify-center gap-2"
          >
            <Navigation className="w-4 h-4 fill-white" />
            <span>START THIS TOUR NOW</span>
          </button>
        </div>
      </div>

    </div>
  );
}
