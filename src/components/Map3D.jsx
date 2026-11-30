import React, { useEffect, useRef, useState } from 'react';
import { Map as LibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

const emptyLine = { type: 'FeatureCollection', features: [] };

function validPosition(point) {
  return Number.isFinite(point?.lat) && Number.isFinite(point?.lng) &&
    point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180;
}

function lineData(points) {
  const coordinates = points.filter(validPosition).map((point) => [point.lng, point.lat]);
  return coordinates.length < 2 ? emptyLine : {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }]
  };
}

export default function Map3D({
  myLocation, hasGpsFix, riders, speakingRiders, gpxRoute, navigationRoute,
  destination, followMode, setFollowMode, scheduledRides, mapFocus,
  onOpenScheduledRide, onOpenRoster, onMapClick, initialView, onViewChange, onFatal, discoveryMode
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const initialMapFocusRef = useRef(mapFocus);
  const callbacksRef = useRef({});
  callbacksRef.current = { onMapClick, onViewChange, onFatal, setFollowMode };
  const [ready, setReady] = useState(false);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    let map;
    try {
      map = new LibreMap({
        container: containerRef.current,
        center: [initialView?.lng ?? myLocation?.lng ?? 77.5946, initialView?.lat ?? myLocation?.lat ?? 12.9716],
        zoom: Math.min(initialView?.zoom ?? 15, 19),
        pitch: 60,
        maxPitch: 75,
        maxZoom: 19,
        attributionControl: false,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              maxzoom: 19
            },
            terrain: {
              type: 'raster-dem',
              url: 'https://tiles.mapterhorn.com/tilejson.json'
            },
            route: { type: 'geojson', data: emptyLine },
            gpx: { type: 'geojson', data: emptyLine }
          },
          layers: [
            { id: 'osm', type: 'raster', source: 'osm' },
            { id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#4285F4', 'line-width': 6, 'line-opacity': 0.95 }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
            { id: 'gpx', type: 'line', source: 'gpx', paint: { 'line-color': '#FF5722', 'line-width': 5, 'line-dasharray': [1, 2] }, layout: { 'line-cap': 'round', 'line-join': 'round' } }
          ],
          terrain: { source: 'terrain', exaggeration: 1 }
        }
      });
    } catch (error) {
      callbacksRef.current.onFatal(error);
      return undefined;
    }

    mapRef.current = map;
    map.on('load', () => setReady(true));
    map.on('click', (event) => callbacksRef.current.onMapClick?.(event.lngLat.lat, event.lngLat.lng));
    map.on('dragstart', (event) => {
      if (event.originalEvent) callbacksRef.current.setFollowMode?.(false);
    });
    map.on('moveend', () => {
      const center = map.getCenter();
      callbacksRef.current.onViewChange?.({ lat: center.lat, lng: center.lng, zoom: map.getZoom() });
    });
    map.on('error', (event) => {
      console.warn('3D map resource error:', event.error);
      setTileError(true);
    });
    map.on('webglcontextlost', () => callbacksRef.current.onFatal(new Error('WebGL context lost')));
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const points = (navigationRoute?.coordinates || []).map(([lat, lng]) => ({ lat, lng }));
    mapRef.current.getSource('route').setData(lineData(points));
    const segments = gpxRoute?.trackSegments?.length ? gpxRoute.trackSegments : [gpxRoute?.trackPoints || []];
    mapRef.current.getSource('gpx').setData({
      type: 'FeatureCollection',
      features: segments.flatMap((segment) => lineData(segment).features)
    });
  }, [ready, navigationRoute, gpxRoute]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return undefined;
    const markers = [];
    const addMarker = (element, position, anchor = 'center') => {
      const marker = new Marker({ element, anchor }).setLngLat([position.lng, position.lat]).addTo(map);
      markers.push(marker);
    };
    const button = (label, className, onClick) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = className;
      element.setAttribute('aria-label', label);
      element.title = label;
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        onClick();
      });
      return element;
    };

    if (hasGpsFix && validPosition(myLocation)) {
      const element = document.createElement('div');
      element.className = 'bikerwala-gps-puck';
      element.innerHTML = '<div class="bikerwala-gps-pulse"></div><div class="bikerwala-gps-core"></div>';
      element.setAttribute('aria-label', 'Current location');
      addMarker(element, myLocation);
    }
    riders.forEach((rider, id) => {
      if (rider.isSelf || !validPosition(rider)) return;
      const element = button(rider.name || 'Rider', `bikerwala-member-avatar${speakingRiders?.get(id) ? ' bikerwala-speaking-glow' : ''}`, () => onOpenRoster?.());
      element.textContent = (rider.name || 'R').charAt(0).toUpperCase();
      addMarker(element, rider);
    });
    scheduledRides.forEach((ride) => {
      if (!validPosition(ride.destination)) return;
      const element = button(ride.title || 'Scheduled ride', 'bikerwala-3d-ride-marker', () => onOpenScheduledRide?.(ride));
      element.textContent = 'R';
      addMarker(element, ride.destination);
    });
    (destination?.stops || navigationRoute?.stops || []).forEach((stop, index) => {
      if (!validPosition(stop)) return;
      const element = document.createElement('div');
      element.className = 'bikerwala-stop-pin';
      element.textContent = String(index + 1);
      element.title = stop.name || `Stop ${index + 1}`;
      addMarker(element, stop);
    });
    if (validPosition(destination)) {
      const element = document.createElement('div');
      element.className = 'bikerwala-3d-destination-marker';
      element.title = destination.name || 'Destination';
      element.setAttribute('aria-label', element.title);
      addMarker(element, destination, 'bottom');
    }
    return () => markers.forEach((marker) => marker.remove());
  }, [ready, myLocation, hasGpsFix, riders, speakingRiders, scheduledRides, destination, navigationRoute, onOpenScheduledRide, onOpenRoster]);

  useEffect(() => {
    if (ready && followMode && hasGpsFix && validPosition(myLocation)) {
      mapRef.current?.easeTo({ center: [myLocation.lng, myLocation.lat], duration: 500 });
    }
  }, [ready, followMode, hasGpsFix, myLocation]);

  useEffect(() => {
    if (ready && mapFocus !== initialMapFocusRef.current && validPosition(mapFocus)) {
      mapRef.current?.jumpTo({ center: [mapFocus.lng, mapFocus.lat], zoom: 13 });
    }
  }, [ready, mapFocus]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" aria-label="3D terrain map" />
      {tileError && <p role="alert" className="absolute top-2 left-2 z-[550] max-w-64 rounded-lg bg-white px-2 py-1 text-xs text-red-700 shadow">Some 3D map or terrain tiles could not be loaded. Try 2D view or check your connection.</p>}
      <div className={`absolute left-2 ${discoveryMode ? 'bottom-20' : 'top-40'} z-[550] rounded bg-white/95 px-1.5 py-1 text-[10px] text-slate-700 shadow`}>
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · <a href="https://mapterhorn.com/attribution" target="_blank" rel="noreferrer">Mapterhorn terrain</a>
      </div>
    </div>
  );
}
