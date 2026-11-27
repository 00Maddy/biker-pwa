import { calculateDistanceMeters } from './geo';
import { exportToGPX, downloadGPXFile } from './gpxParser';

// Tracks ride statistics and breadcrumbs for the day's trip
export class TripLogger {
  constructor() {
    this.breadcrumbs = [];
    this.totalDistanceMeters = 0;
    this.maxSpeedKmh = 0;
    this.startTime = null;
    this.movingTimeSeconds = 0;
    this.lastPositionTime = null;
    this.isRecording = false;

    this.loadSavedTrip();
  }

  loadSavedTrip() {
    try {
      const saved = localStorage.getItem('motosquad_trip_active');
      if (saved) {
        const data = JSON.parse(saved);
        this.totalDistanceMeters = data.totalDistanceMeters || 0;
        this.maxSpeedKmh = data.maxSpeedKmh || 0;
        this.startTime = data.startTime || Date.now();
        this.movingTimeSeconds = data.movingTimeSeconds || 0;
        this.breadcrumbs = data.breadcrumbs || [];
        this.isRecording = true;
      }
    } catch (e) {
      console.warn('Error loading trip from localStorage:', e);
    }
  }

  startTrip() {
    this.breadcrumbs = [];
    this.totalDistanceMeters = 0;
    this.maxSpeedKmh = 0;
    this.startTime = Date.now();
    this.movingTimeSeconds = 0;
    this.lastPositionTime = Date.now();
    this.isRecording = true;
    this.save();
  }

  recordPosition(lat, lng, speedKmh, elevation) {
    if (!this.isRecording || lat == null || lng == null) return;

    const now = Date.now();
    const last = this.breadcrumbs[this.breadcrumbs.length - 1];

    if (last) {
      const deltaMeters = calculateDistanceMeters(last.lat, last.lng, lat, lng);
      // Ignore tiny GPS jitter (< 3 meters)
      if (deltaMeters >= 4) {
        this.totalDistanceMeters += deltaMeters;
        const timeDiffSec = (now - last.time) / 1000;
        if (speedKmh > 3 && timeDiffSec < 30) {
          this.movingTimeSeconds += Math.min(timeDiffSec, 10);
        }
      }
    } else {
      this.startTime = now;
    }

    if (speedKmh > this.maxSpeedKmh) {
      this.maxSpeedKmh = speedKmh;
    }

    this.breadcrumbs.push({
      lat,
      lng,
      speed: speedKmh,
      ele: elevation,
      time: now
    });

    // Save every 15 updates
    if (this.breadcrumbs.length % 15 === 0) {
      this.save();
    }
  }

  save() {
    try {
      localStorage.setItem(
        'motosquad_trip_active',
        JSON.stringify({
          totalDistanceMeters: this.totalDistanceMeters,
          maxSpeedKmh: this.maxSpeedKmh,
          startTime: this.startTime,
          movingTimeSeconds: this.movingTimeSeconds,
          breadcrumbs: this.breadcrumbs
        })
      );
    } catch (e) {}
  }

  getStats() {
    const elapsedSeconds = this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0;
    const distanceKm = (this.totalDistanceMeters / 1000).toFixed(2);
    const avgSpeed =
      this.movingTimeSeconds > 0
        ? Math.round((this.totalDistanceMeters / 1000 / (this.movingTimeSeconds / 3600)) * 10) / 10
        : 0;

    return {
      distanceKm,
      maxSpeedKmh: this.maxSpeedKmh,
      avgSpeedKmh: avgSpeed,
      elapsedSeconds,
      movingTimeSeconds: Math.floor(this.movingTimeSeconds),
      pointCount: this.breadcrumbs.length
    };
  }

  exportGPX(name = 'MotoSquad Ride') {
    if (this.breadcrumbs.length === 0) return null;
    const gpxText = exportToGPX(name, this.breadcrumbs);
    downloadGPXFile(`Ride_${new Date().toISOString().slice(0, 10)}.gpx`, gpxText);
    return gpxText;
  }

  reset() {
    this.breadcrumbs = [];
    this.totalDistanceMeters = 0;
    this.maxSpeedKmh = 0;
    this.startTime = Date.now();
    this.movingTimeSeconds = 0;
    this.save();
  }
}

export const tripLogger = new TripLogger();
