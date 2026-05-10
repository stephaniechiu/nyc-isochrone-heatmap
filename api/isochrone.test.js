import { jest } from '@jest/globals';
import { validateParams, NYC_BOUNDS, VALID_PROFILES } from './isochrone.js';

describe('validateParams', () => {
  const validQuery = {
    lng: '-73.985',
    lat: '40.748',
    profile: 'walking',
    duration: '15',
  };

  test('accepts valid parameters', () => {
    const result = validateParams(validQuery);
    expect(result.valid).toBe(true);
    expect(result.params).toEqual({
      lng: -73.985,
      lat: 40.748,
      profile: 'walking',
      duration: 15,
      depart_at: null,
    });
  });

  test('accepts valid parameters with depart_at', () => {
    const result = validateParams({ ...validQuery, depart_at: '08:00' });
    expect(result.valid).toBe(true);
    expect(result.params.depart_at).toBe('08:00');
  });

  test('rejects missing lng', () => {
    const result = validateParams({ ...validQuery, lng: undefined });
    expect(result.valid).toBe(false);
    expect(result.status).toBe(400);
    expect(result.error).toMatch(/Missing required parameters/);
  });

  test('rejects missing lat', () => {
    const result = validateParams({ ...validQuery, lat: undefined });
    expect(result.valid).toBe(false);
    expect(result.status).toBe(400);
  });

  test('rejects missing profile', () => {
    const result = validateParams({ ...validQuery, profile: undefined });
    expect(result.valid).toBe(false);
    expect(result.status).toBe(400);
  });

  test('rejects missing duration', () => {
    const result = validateParams({ ...validQuery, duration: undefined });
    expect(result.valid).toBe(false);
    expect(result.status).toBe(400);
  });

  test('rejects non-numeric coordinates', () => {
    const result = validateParams({ ...validQuery, lng: 'abc' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/valid numbers/);
  });

  test('rejects coordinates outside NYC bounds', () => {
    const result = validateParams({ ...validQuery, lng: '-80.0', lat: '35.0' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/outside the NYC bounding box/);
  });

  test('rejects coordinates just outside west bound', () => {
    const result = validateParams({
      ...validQuery,
      lng: String(NYC_BOUNDS.minLng - 0.01),
    });
    expect(result.valid).toBe(false);
  });

  test('rejects invalid profile', () => {
    const result = validateParams({ ...validQuery, profile: 'helicopter' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/Invalid profile/);
  });

  test('accepts all valid profiles', () => {
    for (const profile of VALID_PROFILES) {
      const result = validateParams({ ...validQuery, profile });
      expect(result.valid).toBe(true);
    }
  });

  test('rejects duration below 5', () => {
    const result = validateParams({ ...validQuery, duration: '3' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/between 5 and 60/);
  });

  test('rejects duration above 60', () => {
    const result = validateParams({ ...validQuery, duration: '90' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/between 5 and 60/);
  });

  test('rejects non-numeric duration', () => {
    const result = validateParams({ ...validQuery, duration: 'abc' });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/between 5 and 60/);
  });
});
