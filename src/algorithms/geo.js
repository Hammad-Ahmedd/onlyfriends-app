// Geometry helpers for real GPS data (latitude / longitude).
// The same grid is used in the database: cell_x = floor(lng / CELL_DEG), cell_y = floor(lat / CELL_DEG)

export const CELL_DEG = 0.001; // ~111 m north-south, ~96 m east-west in Pakistan
const EARTH_R = 6371000; // meters
const M_PER_DEG_LAT = 111320;

const toRad = (d) => (d * Math.PI) / 180;

// Haversine great-circle distance in meters. O(1)
export function haversine(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Spatial hash key for a coordinate. O(1)
export function cellOf(lat, lng) {
  return { x: Math.floor(lng / CELL_DEG), y: Math.floor(lat / CELL_DEG) };
}

export const cellKey = (x, y) => `${x},${y}`;

export function cellCenter(x, y) {
  return { lat: (y + 0.5) * CELL_DEG, lng: (x + 0.5) * CELL_DEG };
}

// All grid cells that overlap the circle (lat, lng, radiusMeters).
// Returns an inclusive range. Number of cells = O((r / s)^2), independent of n.
export function cellRangeForRadius(lat, lng, radiusMeters) {
  const dLat = radiusMeters / M_PER_DEG_LAT;
  const dLng = radiusMeters / (M_PER_DEG_LAT * Math.max(0.01, Math.cos(toRad(lat))));
  return {
    minX: Math.floor((lng - dLng) / CELL_DEG),
    maxX: Math.floor((lng + dLng) / CELL_DEG),
    minY: Math.floor((lat - dLat) / CELL_DEG),
    maxY: Math.floor((lat + dLat) / CELL_DEG),
  };
}

// Privacy Mode: the exact GPS point never leaves the phone.
// 'approximate' snaps to a ~55 m grid, 'region' reveals only the ~100 m cell center,
// 'precise' shares the exact GPS point (opt-in, for live distance).
export const SNAP_DEG = 0.0005;
export function privatize(lat, lng, mode) {
  if (mode === 'precise') return { lat, lng }; // user opted in to exact live location
  if (mode === 'region') {
    const c = cellOf(lat, lng);
    return cellCenter(c.x, c.y);
  }
  return {
    lat: Math.round(lat / SNAP_DEG) * SNAP_DEG,
    lng: Math.round(lng / SNAP_DEG) * SNAP_DEG,
  };
}

// Distances are shown rounded so they cannot be used to triangulate someone,
// unless the other user chose 'precise' (exact live) mode.
export function formatDistance(m, precise = false) {
  if (precise) {
    if (m < 1000) return `${Math.round(m)} m away`;
    return `${(m / 1000).toFixed(2)} km away`;
  }
  if (m < 50) return 'Less than 50 m';
  if (m < 1000) return `About ${Math.round(m / 50) * 50} m`;
  return `About ${(m / 1000).toFixed(1)} km`;
}

// Compact label for map markers
export function shortDistance(m, precise = false) {
  if (precise) return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
  if (m < 50) return '<50 m';
  if (m < 1000) return `~${Math.round(m / 50) * 50} m`;
  return `~${(m / 1000).toFixed(1)} km`;
}
