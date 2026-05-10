import { jest } from '@jest/globals';
import {
  snapCoordinate,
  mapProfile,
  mapDepartureTime,
  LRUCache,
  PROFILE_MAP,
  TIME_BUCKET_MAP,
} from './isochrone-service.js';

// ===== snapCoordinate =====
describe('snapCoordinate', () => {
  test('rounds to 3 decimal places', () => {
    expect(snapCoordinate(-73.98567)).toBe(-73.986);
  });

  test('keeps values already at 3 decimals', () => {
    expect(snapCoordinate(-74.006)).toBe(-74.006);
  });

  test('rounds positive latitude correctly', () => {
    expect(snapCoordinate(40.74832)).toBe(40.748);
  });

  test('rounds 0.0005 up', () => {
    expect(snapCoordinate(40.7485)).toBe(40.749);
  });

  test('handles whole numbers', () => {
    expect(snapCoordinate(41)).toBe(41.0);
  });
});

// ===== mapProfile =====
describe('mapProfile', () => {
  test('maps Walking to walking', () => {
    expect(mapProfile('Walking')).toBe('walking');
  });

  test('maps Biking to cycling', () => {
    expect(mapProfile('Biking')).toBe('cycling');
  });

  test('maps Car to driving-traffic', () => {
    expect(mapProfile('Car')).toBe('driving-traffic');
  });

  test('maps Subway to transit', () => {
    expect(mapProfile('Subway')).toBe('transit');
  });

  test('throws for unknown mode', () => {
    expect(() => mapProfile('Helicopter')).toThrow(/Unknown transportation mode/);
  });

  test('all PROFILE_MAP keys are handled', () => {
    for (const key of Object.keys(PROFILE_MAP)) {
      expect(() => mapProfile(key)).not.toThrow();
    }
  });
});

// ===== mapDepartureTime =====
describe('mapDepartureTime', () => {
  test('maps Morning Rush to 08:00', () => {
    expect(mapDepartureTime('Morning Rush (7–9 AM)')).toBe('08:00');
  });

  test('maps Midday to 12:00', () => {
    expect(mapDepartureTime('Midday (11 AM–1 PM)')).toBe('12:00');
  });

  test('maps Evening Rush to 18:00', () => {
    expect(mapDepartureTime('Evening Rush (5–7 PM)')).toBe('18:00');
  });

  test('maps Late Night to 23:00', () => {
    expect(mapDepartureTime('Late Night (10 PM–12 AM)')).toBe('23:00');
  });

  test('throws for unknown bucket', () => {
    expect(() => mapDepartureTime('Midnight')).toThrow(/Unknown time bucket/);
  });

  test('all TIME_BUCKET_MAP keys are handled', () => {
    for (const key of Object.keys(TIME_BUCKET_MAP)) {
      expect(() => mapDepartureTime(key)).not.toThrow();
    }
  });
});

// ===== LRUCache =====
describe('LRUCache', () => {
  test('stores and retrieves a value', () => {
    const cache = new LRUCache(5);
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
  });

  test('returns undefined for missing key', () => {
    const cache = new LRUCache(5);
    expect(cache.get('missing')).toBeUndefined();
  });

  test('evicts least recently used when full', () => {
    const cache = new LRUCache(3);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    // Cache is full. Adding 'd' should evict 'a' (oldest).
    cache.set('d', 4);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('d')).toBe(4);
    expect(cache.size).toBe(3);
  });

  test('accessing a key moves it to most recent', () => {
    const cache = new LRUCache(3);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    // Access 'a' to make it most recently used
    cache.get('a');
    // Adding 'd' should now evict 'b' (the oldest untouched)
    cache.set('d', 4);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBeUndefined();
  });

  test('overwriting a key does not increase size', () => {
    const cache = new LRUCache(5);
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.size).toBe(1);
    expect(cache.get('a')).toBe(2);
  });

  test('clear empties the cache', () => {
    const cache = new LRUCache(5);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.get('a')).toBeUndefined();
  });

  test('static key builds a deterministic string', () => {
    const key = LRUCache.key(-73.986, 40.748, 'walking', 15, '08:00');
    expect(key).toBe('-73.986,40.748,walking,15,08:00');
  });
});
