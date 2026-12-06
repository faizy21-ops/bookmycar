// Straight-line distance between two coordinates, in km.
function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Roads are never straight: apply a road factor to approximate driving distance.
const ROAD_FACTOR = 1.3;
const AVG_SPEED_KMPH = 25;

export function tripMetrics(pickup, drop) {
  const km = Math.max(0.5, haversineKm(pickup, drop) * ROAD_FACTOR);
  const distanceKm = Math.round(km * 10) / 10;
  const durationMin = Math.max(3, Math.round((distanceKm / AVG_SPEED_KMPH) * 60));
  return { distanceKm, durationMin };
}

export function calcFare(vehicle, distanceKm) {
  const base = vehicle.baseFare;
  const distance = Math.round(vehicle.perKm * distanceKm);
  const total = Math.max(vehicle.minFare || 0, base + distance);
  return { base, distance, total: Math.round(total) };
}

export function isValidPlace(p) {
  return (
    p &&
    typeof p.address === 'string' &&
    p.address.trim() &&
    Number.isFinite(Number(p.lat)) &&
    Number.isFinite(Number(p.lng)) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180
  );
}
