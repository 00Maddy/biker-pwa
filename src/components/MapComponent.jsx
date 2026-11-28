import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';

export default function MapComponent({
  myLocation,
  riders,
  speakingRiders,
  gpxRoute,
  navigationRoute,
  destination,
  followMode,
  setFollowMode,
  showTraffic = true,
  onOpenRoster,
  onOpenDestinationModal,
  onMapClick
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const trafficLayerRef = useRef(null);
  const selfMarkerRef = useRef(null);
  const peerMarkersRef = useRef(new Map());
  const navPolylineRef = useRef(null);
  const gpxPolylineRef = useRef(null);
  const destMarkerRef = useRef(null);
  const stopMarkersRef = useRef([]);

  // 1. Initialize High-DPI Retina Google Maps Canvas
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = myLocation?.lat || 12.9716;
    const initialLng = myLocation?.lng || 77.5946;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 15,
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
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    });

    // Disable follow mode on manual map drag
    map.on('dragstart', () => {
      setFollowMode?.(false);
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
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

  // 3. Render Cruizr Clean Blue Radar GPS Location Puck
  useEffect(() => {
    if (!mapInstanceRef.current || !myLocation?.lat || !myLocation?.lng) return;
    const map = mapInstanceRef.current;

    const puckIcon = L.divIcon({
      className: 'cruizr-gps-icon-wrapper',
      html: `
        <div class="cruizr-gps-puck">
          <div class="cruizr-gps-pulse"></div>
          <div class="cruizr-gps-core"></div>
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
  }, [myLocation, followMode]);

  // 4. Render Cruizr Squad Member Coins (Matching screenshot 13.16.04)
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
        className: 'cruizr-member-icon-wrapper',
        html: `
          <div class="cruizr-member-avatar ${isSpeaking ? 'cruizr-speaking-glow' : ''}">
            ${isLead ? '<span class="cruizr-crown-badge">👑</span>' : ''}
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
      if (stop.lat && stop.lng) {
        const stopIcon = L.divIcon({
          className: 'cruizr-stop-icon-wrapper',
          html: `
            <div class="cruizr-stop-pin">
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
    if (destination?.lat && destination?.lng) {
      const destIcon = L.divIcon({
        className: 'cruizr-dest-icon-wrapper',
        html: `
          <div class="cruizr-dest-pin">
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
      const latLngs = gpxRoute.trackPoints.map((pt) => [pt.lat, pt.lng]);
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
