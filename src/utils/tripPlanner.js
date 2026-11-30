import { calculateDistanceMeters } from './geo.js';

export function positionFromInputs(latValue, lngValue) {
  if (String(latValue ?? '').trim() === '' || String(lngValue ?? '').trim() === '') return null;
  const lat = Number(latValue);
  const lng = Number(lngValue);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function trackDistanceKm(points) {
  if (!Array.isArray(points) || points.length < 2) return null;
  let meters = 0;
  for (let i = 0; i < points.length; i++) {
    if (!positionFromInputs(points[i]?.lat, points[i]?.lng)) return null;
    if (i > 0) meters += calculateDistanceMeters(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }
  return meters / 1000;
}

export function segmentedTrackDistanceKm(segments) {
  if (!Array.isArray(segments) || !segments.some((segment) => Array.isArray(segment) && segment.length >= 2)) return null;
  let distance = 0;
  for (const segment of segments) {
    if (!Array.isArray(segment) || segment.some((point) => !positionFromInputs(point?.lat, point?.lng))) return null;
    distance += trackDistanceKm(segment) ?? 0;
  }
  return distance;
}

export function fuelEstimate(tank, mileage, reserve, distance, price) {
  const values = [tank, mileage, reserve, distance, price].map((value) =>
    String(value ?? '').trim() === '' ? null : Number(value)
  );
  const [t, m, r, d, p] = values;
  if (![t, m, r].every(Number.isFinite) || t <= 0 || m <= 0 || r < 0 || r >= t) return null;
  const liters = Number.isFinite(d) && d >= 0 ? d / m : null;
  return {
    rangeKm: (t - r) * m,
    liters,
    cost: liters !== null && Number.isFinite(p) && p >= 0 ? liters * p : null
  };
}
