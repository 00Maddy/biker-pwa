const STORAGE_KEY = 'bikerwala_completed_rides';

function readHistory() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  const rides = JSON.parse(saved);
  if (!Array.isArray(rides)) throw new Error('Invalid completed ride history');
  return rides;
}

export function getCompletedRides(userId) {
  return readHistory().filter((ride) => ride.userId === userId);
}

export function saveCompletedRide(userId, stats) {
  const ride = {
    ...stats,
    userId,
    id: `ride-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    completedAt: new Date().toISOString()
  };
  const rides = readHistory();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([ride, ...rides]));
  return ride;
}
