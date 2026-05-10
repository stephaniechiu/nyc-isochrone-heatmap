/**
 * Isochrone API service layer.
 * Handles coordinate snapping, client-side caching, request cancellation,
 * and profile/time mapping.
 */

// ===== Coordinate Snapping =====
// Snap to ~100m grid (~3 decimal places for lat/lng at NYC latitude)
const SNAP_PRECISION = 3;

/**
 * Snap a coordinate to a ~100m grid.
 * @param {number} value - Latitude or longitude.
 * @returns {number} Snapped value.
 */
export function snapCoordinate(value) {
  const factor = Math.pow(10, SNAP_PRECISION);
  return Math.round(value * factor) / factor;
}

// ===== Profile Mapping =====
const PROFILE_MAP = {
  Walking: 'walking',
  Biking: 'cycling',
  Car: 'driving-traffic',
  Subway: 'transit',
};

/**
 * Map a UI transportation label to an API profile string.
 * @param {string} label - One of: Walking, Biking, Car, Subway.
 * @returns {string} API profile value.
 */
export function mapProfile(label) {
  const profile = PROFILE_MAP[label];
  if (!profile) {
    throw new Error(`Unknown transportation mode: "${label}"`);
  }
  return profile;
}

// ===== Time-of-Day Mapping =====
const TIME_BUCKET_MAP = {
  'Morning Rush (7–9 AM)': '08:00',
  'Midday (11 AM–1 PM)': '12:00',
  'Evening Rush (5–7 PM)': '18:00',
  'Late Night (10 PM–12 AM)': '23:00',
};

/**
 * Map a time-of-day preset label to a departure time string.
 * @param {string} label - One of the preset bucket labels.
 * @returns {string} HH:MM departure time string.
 */
export function mapDepartureTime(label) {
  const time = TIME_BUCKET_MAP[label];
  if (!time) {
    throw new Error(`Unknown time bucket: "${label}"`);
  }
  return time;
}

// ===== LRU Cache =====
const MAX_CACHE_SIZE = 200;

export class LRUCache {
  constructor(maxSize = MAX_CACHE_SIZE) {
    this.maxSize = maxSize;
    this.cache = new Map();
  }

  /**
   * Build a cache key from isochrone parameters.
   */
  static key(lng, lat, profile, duration, departureTime) {
    return `${lng},${lat},${profile},${duration},${departureTime}`;
  }

  get(key) {
    if (!this.cache.has(key)) return undefined;
    // Move to end (most recently used)
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Evict least recently used (first entry)
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }

  get size() {
    return this.cache.size;
  }

  clear() {
    this.cache.clear();
  }
}

// ===== Isochrone Fetcher =====

// Module-level state for request cancellation and caching
let activeController = null;
const isochroneCache = new LRUCache();

/**
 * Fetch an isochrone from the serverless proxy.
 * Snaps coordinates, checks cache, cancels in-flight requests.
 *
 * @param {number} lng - Raw longitude from the cursor/click.
 * @param {number} lat - Raw latitude from the cursor/click.
 * @param {string} profileLabel - UI label (Walking, Biking, Car, Subway).
 * @param {number} duration - Minutes (5–60).
 * @param {string} timeBucketLabel - UI label (e.g., "Morning Rush (7–9 AM)").
 * @returns {Promise<object>} GeoJSON FeatureCollection.
 */
export async function fetchIsochrone(
  lng,
  lat,
  profileLabel,
  duration,
  timeBucketLabel
) {
  // Snap coordinates
  const snappedLng = snapCoordinate(lng);
  const snappedLat = snapCoordinate(lat);

  // Map UI labels to API values
  const profile = mapProfile(profileLabel);
  const departureTime = mapDepartureTime(timeBucketLabel);

  // Check cache
  const cacheKey = LRUCache.key(
    snappedLng,
    snappedLat,
    profile,
    duration,
    departureTime
  );
  const cached = isochroneCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  // Cancel any in-flight request
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();
  const { signal } = activeController;

  // Build proxy URL
  const params = new URLSearchParams({
    lng: String(snappedLng),
    lat: String(snappedLat),
    profile,
    duration: String(duration),
    depart_at: departureTime,
  });

  const url = `/api/isochrone?${params.toString()}`;

  const response = await fetch(url, { signal });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `API error: ${response.status}`);
  }

  const geojson = await response.json();

  // Store in cache
  isochroneCache.set(cacheKey, geojson);

  // Clear the active controller since the request completed
  activeController = null;

  return geojson;
}

/**
 * Cancel any in-flight isochrone request.
 */
export function cancelActiveRequest() {
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
}

/**
 * Clear the isochrone cache.
 */
export function clearCache() {
  isochroneCache.clear();
}

export { isochroneCache, PROFILE_MAP, TIME_BUCKET_MAP };
