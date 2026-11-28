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
      const roleColor = rider.color || (isSelf ? '#10B981' : '#38BDF8');

      let distanceStr = '';
      if (!isSelf && myLocation?.lat && myLocation?.lng) {
        const dist = calculateDistanceMeters(myLocation.lat, myLocation.lng, rider.lat, rider.lng);
        distanceStr = ` • ${formatDistance(dist)}`;
      }

      const speakingClass = isSpeaking ? 'ring-2 ring-emerald-400 rim-accent-emerald scale-105' : '';
      const micIndicator = isSpeaking ? `<span style="color: #10B981; font-size: 11px; margin-left: 2px;">🎙️</span>` : '';

      const customHtml = `
        <div class="rider-marker">
          <div class="rider-marker-pin ${speakingClass}" style="background-color: #0F172A; border-color: ${roleColor};">
            <div class="rider-radar-pulse" style="color: ${roleColor};"></div>
            <span style="transform: rotate(${heading}deg); display: inline-block; font-size: 13px; color: ${roleColor}; line-height: 1;">▲</span>
          </div>
          <div class="rider-badge">
            <span style="color: ${roleColor}; font-weight: 700;">${rider.name || 'Rider'}${micIndicator}</span>
            <span style="color: #94A3B8; font-family: monospace; font-size: 10px;">${speed}</span>
            ${distanceStr ? `<span style="color: #64748B; font-size: 9px;">${distanceStr}</span>` : ''}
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

      {/* Floating Modern Precision Map Controls (Right Side Segmented Dock) */}
      <div className="absolute top-4 right-3.5 z-[500] flex flex-col glass-panel rounded-2xl overflow-hidden divide-y divide-white/[0.08] shadow-xl border border-white/10">
        {/* Recenter on Self */}
        <button
          onClick={handleCenterSelf}
          className={`p-2.5 transition-all flex items-center justify-center ${
            followMode
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
          title="Center on My Bike"
        >
          <Locate className="w-4 h-4" />
        </button>

        {/* Fit Squad & Route on Map */}
        <button
          onClick={handleFitAll}
          className="p-2.5 transition-all text-slate-300 hover:text-white hover:bg-white/5 flex items-center justify-center"
          title="Fit Squad & Route on Map"
        >
          <Users className="w-4 h-4" />
        </button>

        {/* Set Destination & Turn-by-Turn Navigation */}
        <button
          onClick={onOpenDestinationModal}
          className={`p-2.5 transition-all flex items-center justify-center ${
            destination
              ? 'bg-sky-500/20 text-sky-400'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
          title="Set Destination & Turn-by-Turn Navigation"
        >
          <Navigation className="w-4 h-4" />
        </button>

        {/* Live Traffic Flow Toggle */}
        <button
          onClick={() => {
            const next = !showTraffic;
            setShowTraffic(next);
            localStorage.setItem('motosquad_show_traffic', String(next));
          }}
          className={`p-2.5 transition-all flex items-center justify-center ${
            showTraffic
              ? 'bg-amber-500/20 text-amber-400'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
          title={showTraffic ? 'Live Traffic: ACTIVE' : 'Live Traffic: OFF'}
        >
          <Car className="w-4 h-4" />
        </button>

        {/* High-Definition Map Layer Selector Toggle */}
        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className={`p-2.5 transition-all flex items-center justify-center w-full ${
              showLayerMenu
                ? 'bg-white/15 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
            title="Switch Map Style"
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Layer Menu Popup */}
          {showLayerMenu && (
            <div className="absolute top-0 right-14 glass-panel rounded-2xl p-2 w-48 shadow-2xl space-y-1 animate-in fade-in slide-in-from-right-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                Map Style
              </div>
              {MAP_STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => switchMapStyle(style.id)}
                  className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-all ${
                    selectedStyleId === style.id
                      ? 'bg-white/15 text-white'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-sm">{style.icon}</span>
                    <span>{style.name}</span>
                  </span>
                  {selectedStyleId === style.id && <Check className="w-3.5 h-3.5 text-emerald-400 font-bold" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
