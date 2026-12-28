export interface GeoCoords {
  lat: number;
  lng: number;
}

const CACHE_KEY = 'fre_geo_cache_v1';
const memCache = new Map<string, GeoCoords | null>();

function loadCache() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, GeoCoords | null>;
    Object.entries(obj).forEach(([k, v]) => memCache.set(k, v));
  } catch {
    // ignore storage errors
  }
}

function saveCache() {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, GeoCoords | null> = {};
    let count = 0;
    memCache.forEach((v, k) => {
      if (count < 120) {
        obj[k] = v;
        count++;
      }
    });
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage errors
  }
}

loadCache();

function isValidCoord(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Extracts latitude/longitude from:
 * - plain "31.4187, 73.0791"
 * - Google Maps URLs containing @lat,lng
 * - Google Maps URLs containing ?q=lat,lng or ll=lat,lng or !3dlat!4dlng
 */
export function parseLatLngFromInput(input: string): GeoCoords | null {
  const s = (input || '').trim();
  if (!s) return null;

  // Google Maps !3dLAT!4dLNG (exact pin)
  const pinMatch = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // @LAT,LNG
  const atMatch = s.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // ?q=LAT,LNG or ll=LAT,LNG or destination=LAT,LNG
  const qMatch = s.match(/[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Plain "LAT, LNG" or "LAT LNG"
  const plainMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  return null;
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(a: GeoCoords, b: GeoCoords): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(100, Math.round(km * 1000 / 50) * 50)} m away`;
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

/**
 * Free OpenStreetMap Nominatim geocoding for Pakistan with caching & fast timeout.
 * Zero paid API keys needed.
 */
export async function geocodePlaceName(rawQuery: string, cityHint = ''): Promise<GeoCoords | null> {
  const q = rawQuery.trim();
  if (!q || q.length < 2) return null;

  // Direct coordinate paste works instantaneously
  const direct = parseLatLngFromInput(q);
  if (direct) return direct;

  const key = `${q.toLowerCase()}|${cityHint.toLowerCase()}`;
  if (memCache.has(key)) {
    return memCache.get(key) ?? null;
  }

  const attempts = [q];
  if (cityHint && !q.toLowerCase().includes(cityHint.toLowerCase())) {
    attempts.push(`${q}, ${cityHint}`);
  }

  for (const term of attempts) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=pk&q=${encodeURIComponent(term)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) continue;
      const rows = (await res.json()) as { lat: string; lon: string }[];
      if (Array.isArray(rows) && rows.length > 0) {
        const lat = Number(rows[0].lat);
        const lng = Number(rows[0].lon);
        if (isValidCoord(lat, lng)) {
          const coords = { lat, lng };
          memCache.set(key, coords);
          saveCache();
          return coords;
        }
      }
    } catch {
      // network/timeout fallback: try next attempt
    } finally {
      window.clearTimeout(timer);
    }
  }

  memCache.set(key, null);
  saveCache();
  return null;
}

export function buildGoogleMapsUrl(lat?: number, lng?: number, fallbackLabel?: string): string {
  if (typeof lat === 'number' && typeof lng === 'number' && isValidCoord(lat, lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  const label = (fallbackLabel || '').trim();
  if (!label) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label + ', Pakistan')}`;
}
