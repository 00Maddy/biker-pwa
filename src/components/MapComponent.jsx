import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';
import { Locate, Users, Compass, Layers, Check, Navigation, Car } from 'lucide-react';

const MAP_STYLES = [
  {
    id: 'google_roadmap',
    name: 'Google Roads',
    icon: '🗺️',
    url: 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 20
  },
  {
    id: 'google_satellite',
    name: 'Google Satellite',
    icon: '🛰️',
    url: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 20
  },
  {
    id: 'google_terrain',
    name: 'Google Terrain',
    icon: '⛰️',
    url: 'https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 20
  },
  {
    id: 'dark_tactical',
    name: 'Tactical Dark',
    icon: '🌙',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 19
  }
];

export default function MapComponent({
  myLocation,
  riders,
  speakingRiders,
  gpxRoute,
  navigationRoute,
  destination,
  followMode,
  setFollowMode,
  onOpenRoster,
  onOpenDestinationModal,
  onMapClick
}) {
  const [selectedStyleId, setSelectedStyleId] = useState(
    localStorage.getItem('motosquad_map_style') || 'google_roadmap'
  );
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [showTraffic, setShowTraffic] = useState(
    localStorage.getItem('motosquad_show_traffic') !== 'false'
  );

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const currentTileLayerRef = useRef(null);
  const trafficLayerRef = useRef(null);
  const markersRef = useRef(new Map());
  const routePolylineRef = useRef(null);
  const navPolylineRef = useRef(null);
  const destMarkerRef = useRef(null);
  const waypointMarkersRef = useRef([]);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = myLocation?.lat || 12.9716;
    const initialLng = myLocation?.lng || 77.5946;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false
    });

    const activeConfig = MAP_STYLES.find((s) => s.id === selectedStyleId) || MAP_STYLES[0];
    const tileLayer = L.tileLayer(activeConfig.url, {
      subdomains: activeConfig.subdomains,
      maxZoom: activeConfig.maxZoom
    }).addTo(map);

    currentTileLayerRef.current = tileLayer;
    mapInstanceRef.current = map;

    // Listen to user map clicks for picking destination pin
    map.on('click', (e) => {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Live Traffic Flow Overlay Layer (Google Traffic tiles)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (showTraffic) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = L.tileLayer(
          'https://mt{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}',
          {
            subdomains: ['0', '1', '2', '3'],
            maxZoom: 20,
            opacity: 0.8
          }
        ).addTo(map);
      }
    } else {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.remove();
        trafficLayerRef.current = null;
      }
    }
  }, [showTraffic]);

  // Render Turn-by-Turn Dynamic Navigation Route and Destination Pin
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (navPolylineRef.current) {
      navPolylineRef.current.remove();
      navPolylineRef.current = null;
    }

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }

    if (navigationRoute?.coordinates?.length > 1) {
      const polyline = L.polyline(navigationRoute.coordinates, {
        color: '#00E5FF',
        weight: 7,
        opacity: 0.95,
        lineJoin: 'round',
        lineCap: 'round'
      }).addTo(map);

      navPolylineRef.current = polyline;
    }

    if (destination?.lat && destination?.lng) {
      const destIcon = L.divIcon({
        className: 'dest-marker',
        html: `
          <div style="background: #00E5FF; border: 2px solid #fff; border-radius: 9999px; box-shadow: 0 0 20px #00E5FF; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; font-size: 20px;">
            🏁
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      destMarkerRef.current = L.marker([destination.lat, destination.lng], { icon: destIcon }).addTo(map);
    }
  }, [navigationRoute, destination]);

  // Switch Tile Layer when style changes
  const switchMapStyle = (styleId) => {
    setSelectedStyleId(styleId);
    localStorage.setItem('motosquad_map_style', styleId);
    setShowLayerMenu(false);

    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;
    const config = MAP_STYLES.find((s) => s.id === styleId) || MAP_STYLES[0];

    if (currentTileLayerRef.current) {
      currentTileLayerRef.current.remove();
    }

    const newLayer = L.tileLayer(config.url, {
      subdomains: config.subdomains,
      maxZoom: config.maxZoom
    }).addTo(map);

    currentTileLayerRef.current = newLayer;
  };

  // Render GPX Route Polyline and Waypoints
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
      routePolylineRef.current = null;
    }

    waypointMarkersRef.current.forEach((m) => m.remove());
    waypointMarkersRef.current = [];

    if (gpxRoute?.trackPoints?.length > 0) {
      const latLngs = gpxRoute.trackPoints.map((pt) => [pt.lat, pt.lng]);
      const polyline = L.polyline(latLngs, {
        color: '#FFB800',
        weight: 6,
        opacity: 0.9,
        dashArray: '1, 8',
        lineCap: 'round'
      }).addTo(map);

      routePolylineRef.current = polyline;

      if (gpxRoute.waypoints?.length > 0) {
        gpxRoute.waypoints.forEach((wpt) => {
          const wptIcon = L.divIcon({
            className: 'wpt-icon',
            html: `
              <div style="background: #161F30; border: 2px solid #FFB800; border-radius: 9999px; padding: 2px 8px; color: #fff; font-size: 11px; font-weight: bold; white-space: nowrap; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
                ${wpt.name}
              </div>
            `,
            iconSize: [80, 26],
            iconAnchor: [40, 13]
          });

          const m = L.marker([wpt.lat, wpt.lng], { icon: wptIcon }).addTo(map);
          waypointMarkersRef.current.push(m);
        });
      }
    }
  }, [gpxRoute]);

  // Update Rider Markers with Speaking Halo Indicators
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;
    const currentMarkerIds = new Set();

    riders.forEach((rider, id) => {
      if (!rider.lat || !rider.lng) return;
      currentMarkerIds.add(id);

      const isSelf = rider.isSelf;
      const isSpeaking = speakingRiders?.get(id) || false;
      const heading = rider.heading || 0;
      const speed = rider.speed != null ? `${rider.speed} km/h` : '0 km/h';
      const roleColor = rider.color || (isSelf ? '#00E676' : '#FFB800');

      let distanceStr = '';
      if (!isSelf && myLocation?.lat && myLocation?.lng) {
        const dist = calculateDistanceMeters(myLocation.lat, myLocation.lng, rider.lat, rider.lng);
        distanceStr = ` • ${formatDistance(dist)}`;
      }

      const speakingClass = isSpeaking ? 'ring-4 ring-emerald-400 shadow-[0_0_25px_#10B981] animate-pulse scale-110' : '';
      const micIndicator = isSpeaking ? `<span style="color: #10B981; font-size: 13px; margin-left: 2px;">🎙️</span>` : '';
      const roleIcon = rider.role?.toLowerCase() === 'leader' ? '👑' : rider.role?.toLowerCase() === 'sweep' ? '🛡️' : '⚡';

      const customHtml = `
        <div class="rider-marker">
          <div class="rider-marker-pin ${speakingClass}" style="background: radial-gradient(circle, ${roleColor} 35%, #0B0F19 100%); border-color: ${roleColor};">
            <div class="rider-radar-pulse" style="color: ${roleColor};"></div>
            <span style="transform: rotate(${heading}deg); display: inline-block; font-size: 16px; filter: drop-shadow(0 0 4px #000);">▲</span>
          </div>
          <div class="rider-badge ${isSpeaking ? 'border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : ''}">
            <span>${roleIcon}</span>
            <span style="color: ${roleColor}; font-weight: 800;">${rider.name || 'Rider'}${micIndicator}</span>
            <span class="text-amber-400 font-mono">${speed}</span>
            ${distanceStr ? `<span class="text-gray-400 text-[10px]">${distanceStr}</span>` : ''}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-leaflet-icon',
        html: customHtml,
        iconSize: [120, 70],
        iconAnchor: [60, 22]
      });

      if (markersRef.current.has(id)) {
        const marker = markersRef.current.get(id);
        marker.setLatLng([rider.lat, rider.lng]);
        marker.setIcon(icon);
      } else {
        const marker = L.marker([rider.lat, rider.lng], { icon }).addTo(map);
        markersRef.current.set(id, marker);
      }
    });

    markersRef.current.forEach((marker, id) => {
      if (!currentMarkerIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    if (followMode && myLocation?.lat && myLocation?.lng) {
      map.panTo([myLocation.lat, myLocation.lng], { animate: true, duration: 0.5 });
    }
  }, [riders, myLocation, followMode, speakingRiders]);

  const handleCenterSelf = () => {
    setFollowMode(true);
    if (mapInstanceRef.current && myLocation?.lat && myLocation?.lng) {
      mapInstanceRef.current.setView([myLocation.lat, myLocation.lng], 16, { animate: true });
    }
  };

  const handleFitAll = () => {
    setFollowMode(false);
    if (!mapInstanceRef.current) return;
    const latLngs = [];
    riders.forEach((r) => {
      if (r.lat && r.lng) latLngs.push([r.lat, r.lng]);
    });
    if (gpxRoute?.trackPoints?.length > 0) {
      gpxRoute.trackPoints.forEach((pt) => latLngs.push([pt.lat, pt.lng]));
    }
    if (latLngs.length > 0) {
      mapInstanceRef.current.fitBounds(L.latLngBounds(latLngs), { padding: [50, 50], maxZoom: 17 });
    }
  };

  return (
    <div className="relative w-full h-full flex-1 overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Tactical Map Controls (Right Side) */}
      <div className="absolute top-4 right-4 z-[500] flex flex-col gap-2.5">
        {/* Recenter on Self */}
        <button
          onClick={handleCenterSelf}
          className={`p-3 rounded-2xl shadow-xl transition-all btn-tactical ${
            followMode
              ? 'bg-emerald-400 text-black font-black shadow-[0_0_18px_rgba(16,185,129,0.5)] ring-2 ring-emerald-300'
              : 'glass-panel text-white hover:text-emerald-400'
          }`}
          title="Center on My Bike"
        >
          <Locate className="w-5 h-5" />
        </button>

        {/* Fit Squad & Route on Map */}
        <button
          onClick={handleFitAll}
          className="p-3 rounded-2xl shadow-xl glass-panel text-amber-400 hover:text-amber-300 transition-all btn-tactical"
          title="Fit Squad & Route on Map"
        >
          <Users className="w-5 h-5" />
        </button>

        {/* Set Destination & Turn-by-Turn Navigation */}
        <button
          onClick={onOpenDestinationModal}
          className={`p-3 rounded-2xl shadow-xl transition-all btn-tactical ${
            destination
              ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow-[0_0_18px_rgba(6,182,212,0.6)] font-black'
              : 'glass-panel text-amber-400 hover:text-amber-300'
          }`}
          title="Set Destination & Turn-by-Turn Navigation"
        >
          <Navigation className="w-5 h-5" />
        </button>

        {/* Live Traffic Flow Toggle */}
        <button
          onClick={() => {
            const next = !showTraffic;
            setShowTraffic(next);
            localStorage.setItem('motosquad_show_traffic', String(next));
          }}
          className={`p-3 rounded-2xl shadow-xl transition-all btn-tactical ${
            showTraffic
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.3)] ring-1 ring-emerald-400'
              : 'glass-panel text-gray-400 hover:text-white'
          }`}
          title={showTraffic ? 'Live Traffic: ACTIVE (Tap to hide)' : 'Live Traffic: OFF (Tap to show)'}
        >
          <span className="text-base leading-none">🚦</span>
        </button>

        {/* High-Definition Map Layer Selector Toggle */}
        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className={`p-3 rounded-2xl shadow-xl transition-all btn-tactical ${
              showLayerMenu
                ? 'bg-amber-400 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                : 'glass-panel text-cyan-400 hover:text-cyan-300'
            }`}
            title="Switch Map Layers (Google Roads, Satellite, Terrain, Dark)"
          >
            <Layers className="w-5 h-5" />
          </button>

          {/* Layer Menu Popup */}
          {showLayerMenu && (
            <div className="absolute top-0 right-14 glass-panel rounded-3xl p-2.5 w-52 shadow-2xl space-y-1.5 animate-in fade-in slide-in-from-right-3">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 px-2 py-1">
                Map Layer
              </div>
              {MAP_STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => switchMapStyle(style.id)}
                  className={`w-full px-3 py-2.5 rounded-2xl text-left text-xs font-black flex items-center justify-between transition-all ${
                    selectedStyleId === style.id
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-md'
                      : 'text-gray-200 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-base">{style.icon}</span>
                    <span>{style.name}</span>
                  </span>
                  {selectedStyleId === style.id && <Check className="w-4 h-4 font-black" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
