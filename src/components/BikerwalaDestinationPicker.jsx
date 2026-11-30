import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Crosshair, PlusCircle, Search, MapPin, 
  Compass, X, Navigation, Fuel, Coffee, Mountain, ChevronRight,
  Flame, Zap, Trash2, CheckCircle2, AlertCircle,
  ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';

// Curated High-Value Motorcycle Ride Destinations (Instant <1ms response)
const CURATED_RIDER_DESTINATIONS = [
  // 1. South India Scenic Passes, Ghats & Coastal Routes
  { name: 'Kanyakumari (Cape Comorin & Sunrise Point)', area: 'Kanniyakumari, Tamil Nadu', lat: 8.0883, lng: 77.5385, category: 'popular', icon: Compass },
  { name: 'Kanniyakumari Beach & Vivekananda Memorial', area: 'Kanyakumari, Tamil Nadu', lat: 8.0780, lng: 77.5550, category: 'popular', icon: Compass },
  { name: 'Madurai (Meenakshi Amman & Ring Road)', area: 'Madurai, Tamil Nadu', lat: 9.9252, lng: 78.1198, category: 'city', icon: MapPin },
  { name: 'Rameswaram & Pamban Sea Bridge', area: 'Ramanathapuram, Tamil Nadu', lat: 9.2876, lng: 79.3129, category: 'popular', icon: Compass },
  { name: 'Dhanushkodi (End of India Ghost Town)', area: 'Rameswaram, Tamil Nadu', lat: 9.1764, lng: 79.4184, category: 'popular', icon: Compass },
  { name: 'Tirunelveli (Nellai Ghat Corridor)', area: 'Tirunelveli, Tamil Nadu', lat: 8.7139, lng: 77.7567, category: 'city', icon: MapPin },
  { name: 'Nandi Hills Sunrise Viewpoint', area: 'Chikkaballapur, Karnataka', lat: 13.3702, lng: 77.6835, category: 'mountain', icon: Mountain },
  { name: 'Ooty (Nilgiris Queen of Hills)', area: 'Nilgiris, Tamil Nadu', lat: 11.4102, lng: 76.6950, category: 'mountain', icon: Mountain },
  { name: 'Kodaikanal Hill Station (72 Hairpins)', area: 'Dindigul, Tamil Nadu', lat: 10.2381, lng: 77.4892, category: 'mountain', icon: Mountain },
  { name: 'Kolli Hills (70 Hairpin Bends)', area: 'Namakkal, Tamil Nadu', lat: 11.2485, lng: 78.3387, category: 'mountain', icon: Mountain },
  { name: 'Valparai Sholayar Ghat (40 Hairpins)', area: 'Coimbatore, Tamil Nadu', lat: 10.3264, lng: 76.9554, category: 'mountain', icon: Mountain },
  { name: 'Yercaud Shevaroy Hills (20 Hairpins)', area: 'Salem, Tamil Nadu', lat: 11.7753, lng: 78.2093, category: 'mountain', icon: Mountain },
  { name: 'Coorg (Madikeri Coffee Hills)', area: 'Kodagu, Karnataka', lat: 12.4244, lng: 75.7382, category: 'mountain', icon: Mountain },
  { name: 'Chikmagalur (Mullayanagiri Peak)', area: 'Chikmagalur, Karnataka', lat: 13.3914, lng: 75.7214, category: 'mountain', icon: Mountain },
  { name: 'Wayanad Thamarassery Ghat (9 Hairpins)', area: 'Wayanad, Kerala', lat: 11.5333, lng: 76.0833, category: 'mountain', icon: Mountain },
  { name: 'Munnar Top Station & Tea Estates', area: 'Idukki, Kerala', lat: 10.0889, lng: 77.0595, category: 'mountain', icon: Mountain },
  { name: 'Varkala Cliff Beach & Coastal Highway', area: 'Thiruvananthapuram, Kerala', lat: 8.7379, lng: 76.7163, category: 'popular', icon: Compass },
  { name: 'Kovalam & Poovar Island Cruise', area: 'Kerala Coast', lat: 8.4004, lng: 76.9787, category: 'popular', icon: Compass },
  { name: 'Pondicherry Promenade Beach (ECR)', area: 'ECR Coast, Puducherry', lat: 11.9416, lng: 79.8083, category: 'popular', icon: Compass },
  { name: 'Mahabalipuram Shore Temple (ECR)', area: 'ECR, Tamil Nadu', lat: 12.6269, lng: 80.1928, category: 'popular', icon: Compass },
  { name: 'Gokarna Om Beach Coastal Highway', area: 'Uttara Kannada, Karnataka', lat: 14.5479, lng: 74.3188, category: 'popular', icon: Compass },
  { name: 'Hampi Heritage Ruins & Tungabhadra', area: 'Vijayanagara, Karnataka', lat: 15.3350, lng: 76.4600, category: 'popular', icon: Compass },
  { name: 'Goa (Palolem, Vagator & Chapora)', area: 'Goa Coast', lat: 15.2993, lng: 74.1240, category: 'popular', icon: Compass },

  // 2. Western & Northern Ghat Passes
  { name: 'Lonavala & Khandala Ghat Pass', area: 'Pune, Maharashtra', lat: 18.7557, lng: 73.4091, category: 'mountain', icon: Mountain },
  { name: 'Mahabaleshwar & Panchgani Ghat', area: 'Satara, Maharashtra', lat: 17.9307, lng: 73.6477, category: 'mountain', icon: Mountain },
  { name: 'Kasara Ghat (Thal Ghat Highway)', area: 'Nashik, Maharashtra', lat: 19.6433, lng: 73.4844, category: 'mountain', icon: Mountain },
  { name: 'Leh & Khardung La Pass (17,982 ft)', area: 'Ladakh', lat: 34.1526, lng: 77.5771, category: 'mountain', icon: Mountain },
  { name: 'Manali & Atal Tunnel (NH-3)', area: 'Kullu, Himachal Pradesh', lat: 32.2432, lng: 77.1892, category: 'mountain', icon: Mountain },
  { name: 'Spiti Valley (Kaza & Kunzum Pass)', area: 'Lahaul & Spiti, HP', lat: 32.2276, lng: 78.0710, category: 'mountain', icon: Mountain },
  { name: 'Rishikesh & Devprayag Ghat Pass', area: 'Uttarakhand', lat: 30.0869, lng: 78.2676, category: 'mountain', icon: Mountain },

  // 3. Highway Pit Stops, Fuel Super-Bunks & Cafes
  { name: 'Highway CCD & Fuel Hub', area: 'Expressway Highway Oasis', lat: 12.8200, lng: 77.4000, category: 'fuel', icon: Fuel },
  { name: 'Shell V-Power Super-Bunk (24x7)', area: 'NH-44 Highway Corridor', lat: 13.0500, lng: 77.6200, category: 'fuel', icon: Fuel },
  { name: 'HPCL COCO Highway Bunk', area: 'NH-48 Expressway Fuel Stop', lat: 12.7900, lng: 77.7200, category: 'fuel', icon: Fuel },
  { name: 'IOCL Swagat Biker Fuel Stop', area: 'Highway Corridor 24x7', lat: 13.1200, lng: 77.5800, category: 'fuel', icon: Fuel },
  { name: 'Biker Pitstop Highway Dhaba', area: 'NH-48 Expressway Food Court', lat: 12.7500, lng: 77.8000, category: 'cafe', icon: Coffee },
  { name: 'Murugan Idli Highway Stop', area: 'NH-45 Grand Southern Trunk', lat: 12.6800, lng: 79.9800, category: 'cafe', icon: Coffee },
  { name: 'Cafe Coffee Day - Highway Oasis', area: 'Bengaluru-Mysuru Expressway', lat: 12.5600, lng: 77.0500, category: 'cafe', icon: Coffee },

  // 4. Major Riding Cities & Hubs
  { name: 'Bengaluru (MG Road, Koramangala & E-City)', area: 'Karnataka', lat: 12.9716, lng: 77.5946, category: 'city', icon: MapPin },
  { name: 'Chennai (Marina Beach, Guindy & ECR)', area: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, category: 'city', icon: MapPin },
  { name: 'Mysuru (Palace & Chamundi Hills)', area: 'Karnataka', lat: 12.2958, lng: 76.6394, category: 'city', icon: MapPin },
  { name: 'Coimbatore (RS Puram & Avinashi Road)', area: 'Tamil Nadu', lat: 11.0168, lng: 76.9558, category: 'city', icon: MapPin },
  { name: 'Salem (Steel City & Highway Hub)', area: 'Tamil Nadu', lat: 11.6643, lng: 78.1460, category: 'city', icon: MapPin },
  { name: 'Trichy (Rockfort & Tollgate)', area: 'Tamil Nadu', lat: 10.7905, lng: 78.7047, category: 'city', icon: MapPin },
  { name: 'Vellore (Golden Temple & Highway)', area: 'Tamil Nadu', lat: 12.9165, lng: 79.1325, category: 'city', icon: MapPin },
  { name: 'Hosur Biker Corridor', area: 'Tamil Nadu Border', lat: 12.7409, lng: 77.8253, category: 'city', icon: MapPin },
  { name: 'Kochi (Fort Kochi & Marine Drive)', area: 'Kerala', lat: 9.9312, lng: 76.2673, category: 'city', icon: MapPin },
  { name: 'Thiruvananthapuram (Trivandrum Central)', area: 'Kerala', lat: 8.5241, lng: 76.9366, category: 'city', icon: MapPin },
  { name: 'Hyderabad (Banjara Hills & Outer Ring Road)', area: 'Telangana', lat: 17.3850, lng: 78.4867, category: 'city', icon: MapPin },
  { name: 'Mumbai (Marine Drive & Bandra Sea Link)', area: 'Maharashtra', lat: 19.0760, lng: 72.8777, category: 'city', icon: MapPin },
  { name: 'Pune (Koregaon Park & FC Road)', area: 'Maharashtra', lat: 18.5204, lng: 73.8567, category: 'city', icon: MapPin },
  { name: 'Delhi NCR (India Gate & CP)', area: 'Delhi', lat: 28.6139, lng: 77.2090, category: 'city', icon: MapPin }
];

export default function BikerwalaDestinationPicker({
  isOpen,
  isHidden = false,
  onClose,
  myLocation,
  currentLocationName = 'Current Location',
  onSelectDestination,
  onRecenter
}) {
  // Active query and selection
  const [destQuery, setDestQuery] = useState('');
  const [selectedDest, setSelectedDest] = useState(null);

  // Intermediate Waypoints / Breaks (Max 3 stops)
  // Each stop: { id, name, lat, lng, type }
  const [stops, setStops] = useState([]);
  
  // Which field is currently focused for search/selection:
  // 'dest' or stop.id (e.g. 'stop-1700000000000')
  const [activeTarget, setActiveTarget] = useState('dest');

  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeCategory, setActiveCategory] = useState('popular'); // 'popular', 'mountain', 'fuel', 'cafe'
  
  const destInputRef = useRef(null);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => destInputRef.current?.focus(), 150);
    } else {
      setDestQuery('');
      setSelectedDest(null);
      setStops([]);
      setActiveTarget('dest');
      setSuggestions([]);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Add a new stop / break (up to 3 stops)
  const handleAddStop = () => {
    if (stops.length >= 3) return;
    const newStopId = `stop-${Date.now()}`;
    const newStop = {
      id: newStopId,
      name: '',
      lat: null,
      lng: null,
      type: 'break'
    };
    const updated = [...stops, newStop];
    setStops(updated);
    setActiveTarget(newStopId);
    setDestQuery('');
    setSuggestions([]);
  };

  // Remove a stop by id
  const handleRemoveStop = (stopId) => {
    const updated = stops.filter(s => s.id !== stopId);
    setStops(updated);
    if (selectedDest?.lat) {
      notifyRouteUpdate(selectedDest, updated);
    }
    if (activeTarget === stopId) {
      setActiveTarget('dest');
      setDestQuery(selectedDest?.name || '');
    }
  };

  // Swap two stops by index
  const handleSwapStops = (idxA, idxB) => {
    if (idxA < 0 || idxA >= stops.length || idxB < 0 || idxB >= stops.length) return;
    const copy = [...stops];
    const temp = copy[idxA];
    copy[idxA] = copy[idxB];
    copy[idxB] = temp;
    setStops(copy);
    if (selectedDest?.lat) {
      notifyRouteUpdate(selectedDest, copy);
    }
  };

  // Swap a stop with the Destination
  const handleSwapStopWithDestination = (stopIndex) => {
    if (stopIndex < 0 || stopIndex >= stops.length) return;
    const targetStop = stops[stopIndex];
    const currentDest = selectedDest || (destQuery ? { name: destQuery, lat: null, lng: null } : null);

    const newDest = {
      name: targetStop.name || '',
      lat: targetStop.lat || null,
      lng: targetStop.lng || null
    };

    const newStops = [...stops];
    newStops[stopIndex] = {
      ...targetStop,
      name: currentDest?.name || '',
      lat: currentDest?.lat || null,
      lng: currentDest?.lng || null
    };

    setStops(newStops);
    setSelectedDest(newDest.name ? newDest : null);
    setDestQuery(newDest.name || '');
    if (newDest.lat) {
      notifyRouteUpdate(newDest, newStops);
    }
  };

  // Move stop Up (towards start)
  const handleMoveStopUp = (index) => {
    if (index > 0) {
      handleSwapStops(index, index - 1);
    }
  };

  // Move stop Down (towards destination)
  const handleMoveStopDown = (index) => {
    if (index < stops.length - 1) {
      handleSwapStops(index, index + 1);
    } else {
      // Last stop moves down -> swaps with destination
      handleSwapStopWithDestination(index);
    }
  };

  // Update stop text manually
  const handleStopQueryChange = (stopId, text) => {
    setStops(prev => prev.map(s => s.id === stopId ? { ...s, name: text } : s));
    setActiveTarget(stopId);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(text);
    }, 200);
  };

  // High-performance Proximity-Biased Location Search (Near places ALWAYS first)
  const performSearch = async (val) => {
    if (!val || val.trim().length === 0) {
      setSuggestions([]);
      return;
    }

    const cleanQuery = val.trim().toLowerCase();

    // 1. Instant local curated matches (<1ms)
    const localMatches = CURATED_RIDER_DESTINATIONS.filter(item => 
      item.name.toLowerCase().includes(cleanQuery) || 
      item.area.toLowerCase().includes(cleanQuery)
    ).map(item => {
      const distM = myLocation?.lat && myLocation?.lng 
        ? calculateDistanceMeters(myLocation.lat, myLocation.lng, item.lat, item.lng)
        : 999999999;
      return {
        name: item.name,
        subtitle: item.area,
        lat: item.lat,
        lng: item.lng,
        type: item.category,
        icon: item.icon,
        distanceMeters: distM,
        distanceStr: distM < 999999999 ? formatDistance(distM) : null
      };
    });

    setIsSearching(true);

    try {
      // 2. Parallel Geocoder Search:
      // A) Nominatim OpenStreetMap strictly scoped to India (countrycodes=in)
      // B) Photon Geocoder with proximity lat/lon bias
      const currentLat = myLocation?.lat || 12.9716;
      const currentLng = myLocation?.lng || 77.5946;
      const isNearIndia = currentLat >= 6 && currentLat <= 38 && currentLng >= 68 && currentLng <= 98;

      const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cleanQuery)}&format=json&addressdetails=1&countrycodes=in&limit=8`;
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&lat=${currentLat}&lon=${currentLng}&location_bias_scale=2.0&limit=10`;

      // Fetch Nominatim and Photon in parallel
      const [nomRes, photonRes] = await Promise.allSettled([
        fetch(nomUrl, { headers: { 'Accept': 'application/json' } }),
        fetch(photonUrl)
      ]);

      const onlineResults = [];

      // Parse Nominatim (Guaranteed 100% India)
      if (nomRes.status === 'fulfilled' && nomRes.value.ok) {
        try {
          const nomData = await nomRes.value.json();
          (nomData || []).forEach(item => {
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            const addr = item.address || {};
            const mainName = item.name || addr.suburb || addr.city || addr.town || item.display_name?.split(',')[0] || cleanQuery;
            const subParts = [addr.suburb || addr.neighbourhood, addr.city || addr.town || addr.county, addr.state].filter(Boolean);
            const subtitle = subParts.length > 0 ? subParts.join(', ') : item.display_name?.split(',').slice(1, 3).join(', ').trim();

            const distM = calculateDistanceMeters(currentLat, currentLng, lat, lng);

            let icon = MapPin;
            if (item.type === 'fuel' || item.class === 'amenity' && item.type === 'fuel') icon = Fuel;
            else if (item.type === 'cafe' || item.type === 'restaurant') icon = Coffee;
            else if (item.type === 'peak' || item.type === 'mountain') icon = Mountain;

            onlineResults.push({
              name: mainName,
              subtitle: subtitle || 'India',
              lat,
              lng,
              type: item.type || 'place',
              icon,
              distanceMeters: distM,
              distanceStr: formatDistance(distM)
            });
          });
        } catch (e) {
          console.warn('Nominatim parse err:', e);
        }
      }

      // Parse Photon (Exclude any place outside India or >2500 km away)
      if (photonRes.status === 'fulfilled' && photonRes.value.ok) {
        try {
          const pData = await photonRes.value.json();
          (pData.features || []).forEach(feat => {
            const props = feat.properties || {};
            const coords = feat.geometry?.coordinates || [];
            const lat = coords[1];
            const lng = coords[0];
            const country = (props.country || '').toLowerCase();
            const countryCode = (props.countrycode || '').toLowerCase();

            // Strictly filter out foreign countries like Nigeria, US, etc. when user is in India
            if (isNearIndia && country && country !== 'india' && countryCode !== 'in') {
              return; // Discard non-Indian locations
            }

            const distM = calculateDistanceMeters(currentLat, currentLng, lat, lng);
            // Motorcycle touring filter: exclude anything > 2,500 km away
            if (isNearIndia && distM > 2500000) {
              return; // Discard far away continents
            }

            const name = props.name || props.street || cleanQuery;
            const parts = [props.city || props.town || props.district, props.state, props.country].filter(Boolean);
            const subtitle = parts.join(', ') || props.type || 'Location';

            let icon = MapPin;
            if (props.type === 'fuel') icon = Fuel;
            else if (props.type === 'cafe' || props.type === 'restaurant') icon = Coffee;
            else if (props.type === 'natural' || props.type === 'peak') icon = Mountain;

            onlineResults.push({
              name,
              subtitle,
              lat,
              lng,
              type: props.type,
              icon,
              distanceMeters: distM,
              distanceStr: formatDistance(distM)
            });
          });
        } catch (e) {
          console.warn('Photon parse err:', e);
        }
      }

      // Merge local curated matches + online geocoder results
      const combined = [...localMatches];
      onlineResults.forEach(item => {
        const alreadyExists = combined.some(c => 
          (Math.abs(c.lat - item.lat) < 0.008 && Math.abs(c.lng - item.lng) < 0.008) ||
          c.name.toLowerCase() === item.name.toLowerCase()
        );
        if (!alreadyExists) combined.push(item);
      });

      // Strict proximity sorting: Nearest places ALWAYS appear at the top!
      combined.sort((a, b) => a.distanceMeters - b.distanceMeters);

      if (combined.length > 0) {
        setSuggestions(combined.slice(0, 8));
        return;
      }
    } catch (err) {
      console.warn('Location lookup err:', err);
    } finally {
      setIsSearching(false);
    }

    // Fallback: local matches sorted by proximity
    localMatches.sort((a, b) => a.distanceMeters - b.distanceMeters);
    setSuggestions(localMatches.slice(0, 6));
  };

  const handleDestQueryChange = (val) => {
    setDestQuery(val);
    setActiveTarget('dest');
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(val);
    }, 200);
  };

  // Helper to notify parent of route updates without closing the picker
  const notifyRouteUpdate = (dest, currentStops) => {
    if (!dest?.lat || !dest?.lng) return;
    const validStops = (currentStops || []).filter(s => s.lat && s.lng);
    onSelectDestination?.({
      name: dest.name,
      lat: dest.lat,
      lng: dest.lng,
      stops: validStops
    });
  };

  // When a location is selected from suggestions or recommendations
  const handleSelectPlace = (place) => {
    if (activeTarget === 'dest') {
      const dest = {
        name: place.name || 'Selected Destination',
        lat: place.lat,
        lng: place.lng
      };
      setSelectedDest(dest);
      setDestQuery(dest.name);
      setSuggestions([]);

      // Inform parent to draw route preview and show bottom route carousel
      // NOTE: We DO NOT close the picker, so rider can still add/edit stops!
      notifyRouteUpdate(dest, stops);
    } else {
      // It's a stop / break
      const updatedStops = stops.map(s => {
        if (s.id === activeTarget) {
          return {
            ...s,
            name: place.name,
            lat: place.lat,
            lng: place.lng,
            type: place.type || 'stop'
          };
        }
        return s;
      });
      setStops(updatedStops);
      setSuggestions([]);

      // If destination is already selected, update route with the new stop!
      if (selectedDest?.lat && selectedDest?.lng) {
        notifyRouteUpdate(selectedDest, updatedStops);
      }

      // Check if there are other unpopulated stops
      const nextEmptyStop = updatedStops.find(s => !s.lat && s.id !== activeTarget);
      if (nextEmptyStop) {
        setActiveTarget(nextEmptyStop.id);
      } else {
        // Return focus to destination
        setActiveTarget('dest');
      }
    }
  };

  // Quick Preset Shortcut for currently active Stop or Destination
  const handleApplyQuickCategory = (catType) => {
    const match = CURATED_RIDER_DESTINATIONS.find(d => d.category === catType);
    if (match) {
      handleSelectPlace(match);
    }
  };

  // Filtered preset recommendations when search query is empty
  const categoryFilters = [
    { id: 'popular', label: '🔥 Popular Rides' },
    { id: 'mountain', label: '⛰️ Hill Ghats' },
    { id: 'fuel', label: '⛽ Fuel & Super-Bunk' },
    { id: 'cafe', label: '☕ Biker Cafes' }
  ];

  const currentCategoryDestinations = CURATED_RIDER_DESTINATIONS.filter(d => 
    activeCategory === 'popular' ? (d.category === 'popular' || d.category === 'mountain') : d.category === activeCategory
  );

  return (
    <div hidden={isHidden} style={{ display: isHidden ? 'none' : undefined }} className="absolute inset-0 z-[650] pointer-events-none flex flex-col justify-between p-3 select-none animate-in fade-in duration-150">
      {/* Top Floating Controls matching screenshot 13.15.55 (1) */}
      <div className="w-full max-w-md mx-auto flex flex-col space-y-2 pointer-events-auto">
        {/* Row 1: Back Button (Left) & Recenter Button (Right) */}
        <div className="flex items-center justify-between">
          <button
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition"
            title="Back to Map"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            onClick={onRecenter}
            className="w-11 h-11 rounded-2xl bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition"
            title="Recenter GPS"
          >
            <Crosshair className="w-5 h-5" />
          </button>
        </div>

        {/* Floating Route Card with Multi-Stop Waypoint Chain */}
        <div className="w-full bg-white rounded-3xl p-4 shadow-2xl border border-slate-200/90 space-y-3">
          <div className="flex items-start gap-3">
            {/* Left Dynamic Vertical Waypoint Timeline */}
            <div className="flex flex-col items-center pt-3 shrink-0">
              {/* Start (Green) */}
              <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
              
              {/* Stops Connectors */}
              {stops.map((stop, idx) => (
                <React.Fragment key={stop.id}>
                  <div className="w-0.5 h-7 bg-amber-300 my-0.5" />
                  <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-amber-100">
                    {idx + 1}
                  </span>
                </React.Fragment>
              ))}

              {/* Destination Connector & Red Dot */}
              <div className="w-0.5 h-7 bg-slate-300 my-0.5" />
              <span className="w-3 h-3 rounded-full bg-red-500 ring-2 ring-red-100" />
            </div>

            {/* Inputs Column: Start -> Stops -> Destination */}
            <div className="flex-1 space-y-2.5">
              {/* 1. Current Location Pill */}
              <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span className="truncate">{currentLocationName}</span>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                  GPS
                </span>
              </div>

              {/* 2. Intermediate Stops & Breaks with Full Swap / Reorder Support */}
              {stops.map((stop, index) => {
                const isFocused = activeTarget === stop.id;
                const isLast = index === stops.length - 1;
                return (
                  <div key={stop.id} className="relative flex items-center gap-1.5 animate-in slide-in-from-top-2 duration-150">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={stop.name}
                        onChange={(e) => handleStopQueryChange(stop.id, e.target.value)}
                        onFocus={() => {
                          setActiveTarget(stop.id);
                          performSearch(stop.name);
                        }}
                        placeholder={`Stop ${index + 1} (e.g. Fuel, CCD Cafe, Break...)`}
                        className={`w-full bg-white border-2 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none transition pr-7 ${
                          isFocused 
                            ? 'border-amber-400 ring-2 ring-amber-200 shadow-sm' 
                            : stop.lat 
                            ? 'border-amber-200 bg-amber-50/20' 
                            : 'border-slate-200'
                        }`}
                      />
                      {stop.name && (
                        <button
                          type="button"
                          onClick={() => {
                            setStops(prev => prev.map(s => s.id === stop.id ? { ...s, name: '', lat: null, lng: null } : s));
                            setSuggestions([]);
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Swap & Reorder Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Move Up */}
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMoveStopUp(index)}
                          className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700 flex items-center justify-center transition active:scale-95"
                          title="Move Stop Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Move Down or Swap with Next / Destination */}
                      <button
                        type="button"
                        onClick={() => handleMoveStopDown(index)}
                        className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700 flex items-center justify-center transition active:scale-95"
                        title={isLast ? "Swap with Destination" : "Swap with Next Stop"}
                      >
                        {isLast ? <ArrowUpDown className="w-3.5 h-3.5 text-amber-600" /> : <ArrowDown className="w-3.5 h-3.5" />}
                      </button>

                      {/* Delete Stop Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveStop(stop.id)}
                        className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition active:scale-95"
                        title="Remove this stop"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* 3. Destination Input with Swap Support (Cyan/Blue Border matching screenshot) */}
              <div className="relative flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    ref={destInputRef}
                    type="text"
                    value={destQuery}
                    onFocus={() => {
                      setActiveTarget('dest');
                      performSearch(destQuery);
                    }}
                    onChange={(e) => handleDestQueryChange(e.target.value)}
                    placeholder="Destination (e.g. Nandi Hills, Ooty, Fuel, Goa...)"
                    className={`w-full bg-white border-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none transition pr-9 ${
                      activeTarget === 'dest'
                        ? 'border-sky-400 ring-2 ring-sky-200'
                        : 'border-slate-200'
                    }`}
                  />
                  {destQuery ? (
                    <button
                      type="button"
                      onClick={() => { setDestQuery(''); setSelectedDest(null); setSuggestions([]); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>

                {/* Swap Destination with Last Stop Button */}
                {stops.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSwapStopWithDestination(stops.length - 1)}
                    className="w-8 h-8 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-sky-600 flex items-center justify-center shrink-0 transition active:scale-95"
                    title="Swap Destination with Stop"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Add Stop / Break Action Bar matching screenshot 13.15.55 (1) */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={handleAddStop}
              disabled={stops.length >= 3}
              className={`text-xs font-bold flex items-center gap-1.5 transition active:scale-98 ${
                stops.length >= 3 
                  ? 'text-slate-300 cursor-not-allowed' 
                  : 'text-[#FF5722] hover:text-[#F4511E]'
              }`}
            >
              <PlusCircle className="w-4 h-4 text-[#FF5722]" />
              <span>Add Stop / Break {stops.length > 0 ? `(${stops.length}/3)` : ''}</span>
            </button>

            <span className="text-[10px] text-slate-400 font-medium">
              {activeTarget !== 'dest' ? 'Selecting for Stop' : 'or tap road on map'}
            </span>
          </div>

          {/* Quick Waypoint Shortcut Chips (Active when Stop is focused) */}
          {activeTarget !== 'dest' && (
            <div className="pt-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">Quick Add:</span>
              <button
                type="button"
                onClick={() => handleApplyQuickCategory('fuel')}
                className="px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-bold border border-amber-200/60 flex items-center gap-1 whitespace-nowrap"
              >
                <Fuel className="w-3 h-3 text-amber-600" />
                <span>⛽ Highway Fuel</span>
              </button>
              <button
                type="button"
                onClick={() => handleApplyQuickCategory('cafe')}
                className="px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-orange-700 text-[10px] font-bold border border-orange-200/60 flex items-center gap-1 whitespace-nowrap"
              >
                <Coffee className="w-3 h-3 text-[#FF5722]" />
                <span>☕ Biker Cafe</span>
              </button>
              <button
                type="button"
                onClick={() => handleApplyQuickCategory('mountain')}
                className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200/60 flex items-center gap-1 whitespace-nowrap"
              >
                <Mountain className="w-3 h-3 text-emerald-600" />
                <span>⛰️ Scenic Pass</span>
              </button>
            </div>
          )}
        </div>

        {/* Live Auto-Complete Search Results (Fast, Proximity-Biased) */}
        {suggestions.length > 0 ? (
          <div className="w-full bg-white rounded-3xl p-2 shadow-2xl border border-slate-200 max-h-72 overflow-y-auto space-y-1 animate-in fade-in">
            <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {activeTarget === 'dest' ? 'Select Destination' : 'Select Stop / Break Location'}
            </div>
            {suggestions.map((item, idx) => {
              const Icon = item.icon || MapPin;
              return (
                <div
                  key={idx}
                  onClick={() => handleSelectPlace(item)}
                  className="p-3 rounded-2xl hover:bg-orange-50/50 transition cursor-pointer flex items-center justify-between gap-3 border border-transparent hover:border-orange-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate leading-snug">{item.name}</h4>
                      <p className="text-[10px] text-slate-500 truncate leading-tight">{item.subtitle}</p>
                    </div>
                  </div>

                  {item.distanceStr && (
                    <span className="text-[10px] font-bold text-[#FF5722] bg-orange-50 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                      {item.distanceStr}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (destQuery.trim() === '' && activeTarget === 'dest') ? (
          /* Recommended High-Value Rider Categories & Recommendations */
          <div className="w-full bg-white/95 backdrop-blur-md rounded-3xl p-3 shadow-xl border border-slate-200 space-y-2.5 animate-in fade-in">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {categoryFilters.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${
                    activeCategory === cat.id
                      ? 'bg-[#FF5722] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Recommendations List */}
            <div className="max-h-60 overflow-y-auto space-y-1">
              {currentCategoryDestinations.slice(0, 5).map((dest, idx) => {
                const Icon = dest.icon || MapPin;
                let dist = null;
                if (myLocation?.lat && myLocation?.lng) {
                  dist = formatDistance(calculateDistanceMeters(myLocation.lat, myLocation.lng, dest.lat, dest.lng));
                }
                return (
                  <div
                    key={idx}
                    onClick={() => handleSelectPlace(dest)}
                    className="p-2.5 rounded-2xl hover:bg-orange-50/50 border border-slate-100 hover:border-orange-100 transition cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{dest.name}</h4>
                        <p className="text-[10px] text-slate-500 truncate">{dest.area}</p>
                      </div>
                    </div>

                    {dist && (
                      <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                        {dist}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : isSearching ? (
          <div className="w-full bg-white rounded-3xl p-4 shadow-xl border border-slate-200 text-center text-xs text-slate-500 font-semibold flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF5722] animate-ping" />
            <span>Searching locations & highways...</span>
          </div>
        ) : null}
      </div>

      <div />
    </div>
  );
}