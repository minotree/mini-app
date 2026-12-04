export type LocationFix = { latitude: number; longitude: number; accuracy: number; timestamp: number };

export const distanceMeters = (a: LocationFix, b: LocationFix): number => {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(x)));
};

export const estimateSpeedKmh = (previous: LocationFix | null, current: LocationFix): number | null => {
  if (!previous || current.accuracy > 50 || previous.accuracy > 50) return null;
  const seconds = (current.timestamp - previous.timestamp) / 1_000;
  if (seconds < 2 || seconds > 30) return null;
  const distance = distanceMeters(previous, current);
  if (distance < Math.max(4, (previous.accuracy + current.accuracy) / 4)) return 0;
  const speed = distance / seconds * 3.6;
  return speed <= 80 ? Math.round(speed * 10) / 10 : null;
};
