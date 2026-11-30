import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';

export default function MapComponent({
  myLocation,
  hasGpsFix,
  riders,
  speakingRiders,
  gpxRoute,
  navigationRoute,
  destination,
  followMode,
  setFollowMode,
  showTraffic = true,
  scheduledRides = [],
  mapFocus,
  onOpenScheduledRide,
  onOpenRoster,
  onOpenDestinationModal,
  onMapClick,
  initialView,
  onViewChange
}) {
  const mapContainerRef = useRef(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const onViewChangeRef = useRef(onViewChange);
  onViewChangeRef.current = onViewChange;
  const initialMapFocusRef = useRef(mapFocus);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const trafficLayerRef = useRef(null);
  const selfMarkerRef = useRef(null);
  const peerMarkersRef = useRef(new Map());
  const navPolylineRef = useRef(null);
  const gpxPolylineRef = useRef(null);
  const destMarkerRef = useRef(null);
  const stopMarkersRef = useRef([]);
  const scheduledMarkersRef = useRef([]);

  // 1. Initialize High-DPI Retina Google Maps Canvas
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = initialView?.lat ?? myLocation?.lat ?? 12.9716;
    const initialLng = initialView?.lng ?? myLocation?.lng ?? 77.5946;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: initialView?.zoom ?? 15,
      zoomControl: false,
      attributionControl: false,
      fadeAnimation: true,
      zoomAnimation: true
    });

    // High-Resolution 2x Retina Google Roadmap Tiles (Crisp vector-sharp roads & typography)
    const baseLayer = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&scale=2',
      {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
        tileSize: 256,
        zoomOffset: 0,
        detectRetina: true
      }
    ).addTo(map);

    baseTileLayerRef.current = baseLayer;
    mapInstanceRef.current = map;

    // Handle user tap to pick destination
    map.on('click', (e) => {
      onMapClickRef.current?.(e.latlng.lat, e.latlng.lng);
    });

    // Disable follow mode on manual map drag
    map.on('dragstart', () => {
      setFollowMode?.(false);
    });
    map.on('moveend', () => {
      const center = map.getCenter();
      onViewChangeRef.current?.({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseTileLayerRef.current = null;
      trafficLayerRef.current = null;
      selfMarkerRef.current = null;
      peerMarkersRef.current.clear();
      navPolylineRef.current = null;
      gpxPolylineRef.current = null;
      destMarkerRef.current = null;
      stopMarkersRef.current = [];
      scheduledMarkersRef.current = [];
    };
  }, []);

  // 2. High-DPI Live Google Traffic Flow Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (showTraffic) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = L.tileLayer(
          'https://mt{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}&scale=2',
          {
            subdomains: ['0', '1', '2', '3'],
            maxZoom: 20,
            opacity: 0.85,
            detectRetina: true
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

  // 3. Render Bikerwala Clean Blue Radar GPS Location Puck
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    if (!hasGpsFix || myLocation?.lat == null || myLocation?.lng == null) {
      selfMarkerRef.current?.remove();
      selfMarkerRef.current = null;
      return;
    }
    const map = mapInstanceRef.current;

    const puckIcon = L.divIcon({
      className: 'bikerwala-gps-icon-wrapper',
      html: `
        <div class="bikerwala-gps-puck">
          <div class="bikerwala-gps-pulse"></div>
          <div class="bikerwala-gps-core"></div>
        </div>
      `,
      iconSize: [52, 52],
      iconAnchor: [26, 26]
    });

    if (selfMarkerRef.current) {
      selfMarkerRef.current.setLatLng([myLocation.lat, myLocation.lng]);
    } else {
      selfMarkerRef.current = L.marker([myLocation.lat, myLocation.lng], {
        icon: puckIcon,
        zIndexOffset: 1000
      }).addTo(map);
    }

    if (followMode) {
      map.panTo([myLocation.lat, myLocation.lng], { animate: true, duration: 0.5 });
    }
  }, [myLocation, followMode, hasGpsFix]);

  useEffect(() => {
    if (!mapInstanceRef.current || !mapFocus || mapFocus === initialMapFocusRef.current) return;
    mapInstanceRef.current.setView([mapFocus.lat, mapFocus.lng], 13);
  }, [mapFocus]);

  useEffect(() => {
    scheduledMarkersRef.current.forEach((marker) => marker.remove());
    scheduledMarkersRef.current = [];
    if (!mapInstanceRef.current) return;
    scheduledRides.forEach((ride) => {
      const icon = L.divIcon({
        className: '',
        html: '<div class="w-8 h-8 rounded-full bg-[#FF5722] border-2 border-white shadow-md flex items-center justify-center text-white text-xs font-bold">R</div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      const marker = L.marker([ride.destination.lat, ride.destination.lng], { icon, title: ride.title || 'Scheduled ride' });
      const label = document.createElement('span');
      label.textContent = ride.title || 'Scheduled ride';
      marker.bindTooltip(label);
      marker.on('click', () => onOpenScheduledRide?.(ride));
      marker.addTo(mapInstanceRef.current);
      marker.getElement()?.setAttribute('aria-label', ride.title || 'Scheduled ride');
      scheduledMarkersRef.current.push(marker);
    });
    return () => {
      scheduledMarkersRef.current.forEach((marker) => marker.remove());
      scheduledMarkersRef.current = [];
    };
  }, [scheduledRides, onOpenScheduledRide]);

  // 4. Render Bikerwala Squad Member Coins (Matching screenshot 13.16.04)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;
    const currentPeerIds = new Set();

    riders.forEach((rider, id) => {
      if (rider.isSelf || !rider.lat || !rider.lng) return;
      currentPeerIds.add(id);

      const isSpeaking = speakingRiders?.get(id) || false;
      const initial = (rider.name || 'R').charAt(0).toUpperCase();
      const isLead = (rider.role || '').toUpperCase() === 'LEAD';

      const memberIcon = L.divIcon({
        className: 'bikerwala-member-icon-wrapper',
        html: `
          <div class="bikerwala-member-avatar ${isSpeaking ? 'bikerwala-speaking-glow' : ''}">
            ${isLead ? '<span class="bikerwala-crown-badge">👑</span>' : ''}
            <span>${initial}</span>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      if (peerMarkersRef.current.has(id)) {
        const marker = peerMarkersRef.current.get(id);
        marker.setLatLng([rider.lat, rider.lng]);
        marker.setIcon(memberIcon);
      } else {
        const marker = L.marker([rider.lat, rider.lng], { icon: memberIcon }).addTo(map);
        marker.on('click', () => onOpenRoster?.());
        peerMarkersRef.current.set(id, marker);
      }
    });

    // Remove disconnected peers
    peerMarkersRef.current.forEach((marker, id) => {
      if (!currentPeerIds.has(id)) {
        marker.remove();
        peerMarkersRef.current.delete(id);
      }
    });
  }, [riders, speakingRiders]);

  // 5. Render Navigation Route Polyline & Destination Pin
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

    // Clear previous stop markers
    stopMarkersRef.current.forEach(m => m.remove());
    stopMarkersRef.current = [];

    // Google Navigation Style Blue Polyline
    if (navigationRoute?.coordinates?.length > 1) {
      const polyline = L.polyline(navigationRoute.coordinates, {
        color: '#4285F4',
        weight: 6,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      navPolylineRef.current = polyline;
    }

    // Render Intermediate Stop / Break Waypoints (Amber Badges)
    const activeStops = destination?.stops || navigationRoute?.stops || [];
    activeStops.forEach((stop, idx) => {
      if (Number.isFinite(stop.lat) && Number.isFinite(stop.lng)) {
        const stopIcon = L.divIcon({
          className: 'bikerwala-stop-icon-wrapper',
          html: `
            <div class="bikerwala-stop-pin">
              <span>${idx + 1}</span>
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const stopMarker = L.marker([stop.lat, stop.lng], { icon: stopIcon })
          .bindPopup(`<div style="font-weight:bold; font-size:12px; color:#D97706;">Stop ${idx + 1}: ${stop.name}</div>`)
          .addTo(map);

        stopMarkersRef.current.push(stopMarker);
      }
    });

    // Google Maps Red Teardrop Destination Pin
    if (Number.isFinite(destination?.lat) && Number.isFinite(destination?.lng)) {
      const destIcon = L.divIcon({
        className: 'bikerwala-dest-icon-wrapper',
        html: `
          <div class="bikerwala-dest-pin">
            <svg viewBox="0 0 24 32" width="32" height="42">
              <path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 32 12 32C12 32 24 21 24 12C24 5.37 18.63 0 12 0Z" fill="#EA4335" />
              <circle cx="12" cy="11" r="4.5" fill="#FFFFFF" />
            </svg>
          </div>
        `,
        iconSize: [32, 42],
        iconAnchor: [16, 42]
      });

      destMarkerRef.current = L.marker([destination.lat, destination.lng], { icon: destIcon }).addTo(map);
    }
  }, [navigationRoute, destination]);

  // 6. Render GPX Route Trail if loaded
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (gpxPolylineRef.current) {
      gpxPolylineRef.current.remove();
      gpxPolylineRef.current = null;
    }

    if (gpxRoute?.trackPoints?.length > 0) {
      const segments = gpxRoute.trackSegments?.length ? gpxRoute.trackSegments : [gpxRoute.trackPoints];
      const latLngs = segments.map((segment) => segment.map((pt) => [pt.lat, pt.lng]));
      const polyline = L.polyline(latLngs, {
        color: '#FF5722',
        weight: 5,
        opacity: 0.9,
        dashArray: '3, 8',
        lineCap: 'round'
      }).addTo(map);

      gpxPolylineRef.current = polyline;
    }
  }, [gpxRoute]);

  return <div ref={mapContainerRef} className="w-full h-full" />;
}
