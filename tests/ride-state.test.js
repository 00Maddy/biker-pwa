import assert from 'node:assert/strict';
import test from 'node:test';

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key)
};
globalThis.window = { addEventListener() {} };

const { CloudSyncService } = await import('../src/services/cloudSync.js');
const { TripLogger } = await import('../src/utils/tripLogger.js');
const { getCompletedRides, saveCompletedRide } = await import('../src/services/rideHistory.js');
const { NavigationService } = await import('../src/services/navigationService.js');
const { positionFromInputs, segmentedTrackDistanceKm, fuelEstimate } = await import('../src/utils/tripPlanner.js');
const { exportToGPX } = await import('../src/utils/gpxParser.js');

test('local schedules remain scoped to their convoy', async () => {
  storage.clear();
  const service = new CloudSyncService();
  service.isConfigured = false;
  service.roomCode = 'ROOM-A';
  const savedA = await service.scheduleRide({ title: 'Ride A' });
  service.roomCode = 'ROOM-B';
  const savedB = await service.scheduleRide({ title: 'Ride B' });
  assert.equal(savedA.storage, 'local');
  assert.notEqual(savedA.id, savedB.id);
  assert.deepEqual((await service.fetchScheduledRides()).map((ride) => ride.title), ['Ride B']);
  service.roomCode = 'ROOM-A';
  assert.deepEqual((await service.fetchScheduledRides()).map((ride) => ride.title), ['Ride A']);
  assert.ok(JSON.parse(storage.get('bikerwala_scheduled_rides')).some((ride) => ride.id === savedA.id));
});

test('queued convoy signals keep the room they originated in', async () => {
  const service = new CloudSyncService();
  service.isConfigured = false;
  service.roomCode = 'ROOM-A';
  await service.sendSignal({ type: 'SOS', note: 'Assistance requested' });
  service.roomCode = 'ROOM-B';
  assert.equal(service.offlineQueue[0].roomCode, 'ROOM-A');
  assert.equal(service.offlineQueue[0].payload.type, 'SOS');
});

test('stopping a trip retains recorded stats without recording later positions', () => {
  storage.clear();
  const logger = new TripLogger();
  logger.startTrip();
  logger.recordPosition(12, 77, 12, 0);
  logger.recordPosition(12.001, 77, 25, 0);
  logger.stopTrip();
  const stopped = logger.getStats();
  logger.recordPosition(13, 78, 100, 0);
  assert.equal(stopped.pointCount, 2);
  assert.equal(stopped.maxSpeedKmh, 25);
  assert.equal(logger.getStats().pointCount, 2);
  assert.equal(storage.has('bikerwala_trip_active'), false);
});

test('a GPS fix without speed does not report a measured speed', () => {
  storage.clear();
  const logger = new TripLogger();
  logger.startTrip();
  logger.recordPosition(12, 77, null, null);
  assert.equal(logger.getStats().hasSpeedMeasurement, false);
  logger.recordPosition(12, 77, 0, null);
  assert.equal(logger.getStats().hasSpeedMeasurement, true);
  assert.equal(logger.getStats().maxSpeedKmh, 0);
});

test('completed ride history persists separately for each account', () => {
  storage.clear();
  saveCompletedRide('rider-a', { destinationName: 'First route', distanceKm: '2.5', durationStr: '00:10:00' });
  saveCompletedRide('rider-b', { destinationName: 'Second route', distanceKm: null, durationStr: '00:02:00' });
  assert.deepEqual(getCompletedRides('rider-a').map((ride) => ride.destinationName), ['First route']);
  assert.deepEqual(getCompletedRides('rider-b').map((ride) => ride.destinationName), ['Second route']);
});

test('a cancelled route preview cannot replace the active route', async () => {
  const originalFetch = globalThis.fetch;
  let release;
  const response = new Promise((resolve) => { release = resolve; });
  globalThis.fetch = async () => ({ ok: true, json: () => response });
  try {
    const service = new NavigationService();
    const controller = new AbortController();
    const pending = service.calculateRoute(12, 77, 13, 78, [], { signal: controller.signal });
    controller.abort();
    release({ routes: [{ geometry: { coordinates: [[77, 12], [78, 13]] }, legs: [{ distance: 5000, duration: 600, steps: [] }] }] });
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(service.activeRoute, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('planner validates coordinates, including zero, without inventing a position', () => {
  assert.deepEqual(positionFromInputs('0', '0'), { lat: 0, lng: 0 });
  assert.equal(positionFromInputs('', '77'), null);
  assert.equal(positionFromInputs('91', '77'), null);
  assert.equal(positionFromInputs('12', '181'), null);
});

test('GPX distance uses point geometry without connecting separate segments', () => {
  const segments = [[{ lat: 0, lng: 0 }, { lat: 0, lng: 0.01 }], [{ lat: 10, lng: 10 }, { lat: 10, lng: 10.01 }]];
  const distance = segmentedTrackDistanceKm(segments);
  assert.ok(distance > 2.1 && distance < 2.3);
  assert.equal(segmentedTrackDistanceKm([[{ lat: 0, lng: 0 }]]), null);
});

test('fuel estimates require rider values and allow a zero reserve', () => {
  assert.equal(fuelEstimate('', 25, 0, 100, 100), null);
  assert.equal(fuelEstimate(10, 25, 10, 100, 100), null);
  assert.deepEqual(fuelEstimate(10, 25, 0, 100, 100), { rangeKm: 250, liters: 4, cost: 400 });
  assert.deepEqual(fuelEstimate(10, 25, 0, null, null), { rangeKm: 250, liters: null, cost: null });
});

test('GPX export retains segments and escapes names without fabricating timestamps', () => {
  const segments = [[{ lat: 0, lng: 0 }, { lat: 1, lng: 1 }], [{ lat: 2, lng: 2 }]];
  const xml = exportToGPX('Ride & <tour>', segments.flat(), [{ lat: 0, lng: 0, name: 'A & B' }], segments);
  assert.equal((xml.match(/<trkseg>/g) || []).length, 2);
  assert.match(xml, /Ride &amp; &lt;tour&gt;/);
  assert.match(xml, /<name>A &amp; B<\/name>/);
  assert.equal((xml.match(/<time>/g) || []).length, 1);
});

test('trip save reports device-only storage when cloud is unavailable', async () => {
  storage.clear();
  const service = new CloudSyncService();
  service.isConfigured = false;
  const result = await service.saveTripPlan({ id: 'trip-test', title: 'Test trip' });
  assert.equal(result.storage, 'local');
  assert.equal(JSON.parse(storage.get('bikerwala_trip_plans'))[0].title, 'Test trip');
});

test('trip save reports device-only storage when a cloud write fails', async () => {
  storage.clear();
  const service = new CloudSyncService();
  service.isConfigured = true;
  service.db = {};
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const result = await service.saveTripPlan({ id: 'trip-offline', title: 'Offline trip' });
    assert.equal(result.storage, 'local');
    assert.equal(JSON.parse(storage.get('bikerwala_trip_plans'))[0].title, 'Offline trip');
  } finally { console.warn = originalWarn; }
});

test('routing retains valid equator and prime meridian stops', async () => {
  const originalFetch = globalThis.fetch;
  let url;
  globalThis.fetch = async (input) => {
    url = input;
    return { ok: true, json: async () => ({ routes: [{ geometry: { coordinates: [[1, 1], [0, 0], [2, 2]] }, legs: [] }] }) };
  };
  try {
    const service = new NavigationService();
    const result = await service.calculateRoute(1, 1, 2, 2, [{ lat: 0, lng: 0 }]);
    assert.match(url, /1,1;0,0;2,2/);
    assert.deepEqual(result.stops, [{ lat: 0, lng: 0 }]);
  } finally { globalThis.fetch = originalFetch; }
});
