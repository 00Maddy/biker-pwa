import { calculateDistanceMeters } from '../utils/geo.js';
import { soundPlayer } from '../utils/audioAlert.js';

// Public high-speed OSRM routing endpoint for driving/motorcycle
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';

export class NavigationService {
  constructor() {
    this.activeRoute = null;
    this.destination = null;
    this.isNavigating = false;
    this.lastRecalcTime = 0;
// In constructor, add a flag to avoid repeated reroute triggers
    this.isRerouting = false;

    // When a route is successfully calculated, clear the rerouting flag
    // (this will be done at the end of calculateRoute)

    this.onRouteUpdate = null;
    this.onTurnInstruction = null;
    this.onRerouting = null;
  }

  // Calculate route between start, stops, and destination
  async calculateRoute(startLat, startLng, destLat, destLng, stops = [], { signal } = {}) {
    try {
      const validStops = (stops || []).filter(s => s && Number.isFinite(s.lat) && Number.isFinite(s.lng) && Math.abs(s.lat) <= 90 && Math.abs(s.lng) <= 180);
      const allPoints = [
        { lat: startLat, lng: startLng },
        ...validStops,
        { lat: destLat, lng: destLng }
      ];
      const coordString = allPoints.map(p => `${p.lng},${p.lat}`).join(';');
      const url = `${OSRM_URL}/${coordString}?overview=full&geometries=geojson&steps=true`;
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Routing HTTP error: ${response.status}`);
      const data = await response.json();

      if (!data.routes || data.routes.length === 0) {
        throw new Error('No route found to destination');
      }

      const route = data.routes[0];
      const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      
      let totalDistMeters = 0;
      let totalDurationSecs = 0;
      const steps = [];

      if (route.legs) {
        route.legs.forEach((leg) => {
          totalDistMeters += leg.distance || 0;
          totalDurationSecs += leg.duration || 0;
          if (leg.steps) {
            leg.steps.forEach((s) => {
              const type = s.maneuver?.type || 'straight';
              const modifier = s.maneuver?.modifier || '';
              const name = s.name || 'Unnamed road';
              const dist = Math.round(s.distance);
              const loc = s.maneuver?.location ? [s.maneuver.location[1], s.maneuver.location[0]] : null;

              steps.push({
                type,
                modifier,
                name,
                distance: dist,
                location: loc,
                instruction: this.formatInstruction(type, modifier, name)
              });
            });
          }
        });
      }

      const distanceKm = (totalDistMeters / 1000).toFixed(1);
      const durationMins = Math.round(totalDurationSecs / 60);

      if (signal?.aborted) throw new DOMException('Route request cancelled', 'AbortError');
      this.activeRoute = {
        coordinates,
        distanceKm,
        durationMins,
        steps,
        stops: validStops,
        destination: { lat: destLat, lng: destLng }
      };

      this.destination = { lat: destLat, lng: destLng };
      this.isNavigating = true;
  // In constructor, add a flag to avoid repeated reroute triggers
    this.isRerouting = false;

    // When a route is successfully calculated, clear the rerouting flag
    // (this will be done at the end of calculateRoute)


      // Reset last recalc timestamp now that we have a fresh route
      this.lastRecalcTime = Date.now();
      this.onRouteUpdate?.(this.activeRoute);
      return this.activeRoute;
    } catch (err) {
      if (err.name !== 'AbortError') console.warn('Navigation calculateRoute error:', err);
      throw err;
    }
  }

  // Format clean turn-by-turn text instructions
  formatInstruction(type, modifier, name) {
    const road = name && name !== 'Unnamed road' ? ` onto ${name}` : '';
    if (type === 'depart') return `Head toward ${name || 'route'}`;
    if (type === 'arrive') return `You have arrived at your destination`;
    if (type === 'roundabout') return `Take roundabout${road}`;
    if (type === 'turn') {
      if (modifier.includes('right')) return `Turn right${road}`;
      if (modifier.includes('left')) return `Turn left${road}`;
      if (modifier.includes('slight right')) return `Bear right${road}`;
      if (modifier.includes('slight left')) return `Bear left${road}`;
      if (modifier.includes('sharp right')) return `Sharp right${road}`;
      if (modifier.includes('sharp left')) return `Sharp left${road}`;
      if (modifier.includes('uturn')) return `Make a U-turn${road}`;
    }
    if (type === 'fork') return `Keep ${modifier || 'straight'}${road}`;
    return `Continue straight${road}`;
  }

  // Handle live rider position updates & check for off-route deviation
  updatePosition(currentLat, currentLng, speedKmh = 0) {
    if (!this.isNavigating || !this.activeRoute || !this.destination) return null;

    const coords = this.activeRoute.coordinates;
    if (!coords || coords.length < 2) return null;

    // 1. Calculate minimum distance from current position to route polyline
    const minDistanceToRoute = this.getMinDistanceToPolyline(currentLat, currentLng, coords);

    // 2. Off-Route Detection & Auto Re-Routing (Threshold: 75m deviation while moving)
    const now = Date.now();
    if (minDistanceToRoute > 75 && now - this.lastRecalcTime > 8000) {
      this.lastRecalcTime = now;
      this.onRerouting?.();
      soundPlayer.speak('Off route detected. Recalculating route...');

      // Recalculate route automatically from current position
      this.calculateRoute(currentLat, currentLng, this.destination.lat, this.destination.lng).catch((e) => {
        console.warn('Auto reroute failed:', e);
      });
      return { isOffRoute: true, minDistanceToRoute };
    }

    // 3. Turn-by-Turn Instruction Step Tracking
    const upcomingStep = this.findUpcomingStep(currentLat, currentLng);
    if (upcomingStep) {
      this.onTurnInstruction?.(upcomingStep);

      // Voice prompt when within 150m of upcoming turn
      if (upcomingStep.distanceToTurn < 150 && upcomingStep.stepIndex !== this.lastAnnouncedStepIndex) {
        this.lastAnnouncedStepIndex = upcomingStep.stepIndex;
        soundPlayer.speak(`In ${upcomingStep.distanceToTurn} meters, ${upcomingStep.step.instruction}`);
      }
    }

    return {
      isOffRoute: false,
      minDistanceToRoute,
      upcomingStep
    };
  }

  // Find nearest upcoming step along the route
  findUpcomingStep(currentLat, currentLng) {
    if (!this.activeRoute?.steps?.length) return null;

    for (let i = 0; i < this.activeRoute.steps.length; i++) {
      const step = this.activeRoute.steps[i];
      if (step.location) {
        const dist = calculateDistanceMeters(currentLat, currentLng, step.location[0], step.location[1]);
        if (dist > 15 && dist < 1200) {
          return {
            step,
            stepIndex: i,
            distanceToTurn: Math.round(dist)
          };
        }
      }
    }
    return null;
  }

  // Distance from point to polyline in meters
  getMinDistanceToPolyline(lat, lng, polyline) {
    let minDistance = Infinity;
    for (let i = 0; i < polyline.length - 1; i++) {
      const p1 = polyline[i];
      const p2 = polyline[i + 1];
      const d = this.distToSegment(lat, lng, p1[0], p1[1], p2[0], p2[1]);
      if (d < minDistance) minDistance = d;
    }
    return minDistance;
  }

  // Distance from point to line segment
  distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return calculateDistanceMeters(px, py, x1, y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * (x2 - x1);
    const projY = y1 + t * (y2 - y1);
    return calculateDistanceMeters(px, py, projX, projY);
  }

  stopNavigation() {
    this.isNavigating = false;
    this.activeRoute = null;
    this.destination = null;
    this.onRouteUpdate?.(null);
    this.onTurnInstruction?.(null);
  }
}

export const navigationService = new NavigationService();
