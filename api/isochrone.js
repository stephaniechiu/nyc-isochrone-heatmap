/**
 * Serverless proxy for isochrone API requests.
 * Keeps Mapbox and transit API tokens server-side — never exposed to the client.
 *
 * Query parameters:
 *   lng        - Longitude (required)
 *   lat        - Latitude (required)
 *   profile    - One of: walking, cycling, driving-traffic, transit (required)
 *   duration   - Minutes, 5–60 (required)
 *   depart_at  - HH:MM departure time string (optional, used for transit)
 */

// NYC bounding box (generous padding around the five boroughs)
const NYC_BOUNDS = {
  minLng: -74.3,
  maxLng: -73.65,
  minLat: 40.48,
  maxLat: 40.95,
};

const VALID_PROFILES = ['walking', 'cycling', 'driving-traffic', 'transit'];

/**
 * Validate incoming query parameters.
 * Returns { valid: true, params } or { valid: false, error, status }.
 */
function validateParams(query) {
  const { lng, lat, profile, duration, depart_at } = query;

  if (!lng || !lat || !profile || !duration) {
    return {
      valid: false,
      status: 400,
      error: 'Missing required parameters: lng, lat, profile, duration',
    };
  }

  const lngNum = parseFloat(lng);
  const latNum = parseFloat(lat);

  if (Number.isNaN(lngNum) || Number.isNaN(latNum)) {
    return {
      valid: false,
      status: 400,
      error: 'lng and lat must be valid numbers',
    };
  }

  if (
    lngNum < NYC_BOUNDS.minLng ||
    lngNum > NYC_BOUNDS.maxLng ||
    latNum < NYC_BOUNDS.minLat ||
    latNum > NYC_BOUNDS.maxLat
  ) {
    return {
      valid: false,
      status: 400,
      error: 'Coordinates are outside the NYC bounding box',
    };
  }

  if (!VALID_PROFILES.includes(profile)) {
    return {
      valid: false,
      status: 400,
      error: `Invalid profile "${profile}". Must be one of: ${VALID_PROFILES.join(', ')}`,
    };
  }

  const durationNum = parseInt(duration, 10);
  if (Number.isNaN(durationNum) || durationNum < 5 || durationNum > 60) {
    return {
      valid: false,
      status: 400,
      error: 'Duration must be an integer between 5 and 60',
    };
  }

  return {
    valid: true,
    params: {
      lng: lngNum,
      lat: latNum,
      profile,
      duration: durationNum,
      depart_at: depart_at || null,
    },
  };
}

/**
 * Fetch an isochrone from the Mapbox Isochrone API.
 */
async function fetchMapboxIsochrone({ lng, lat, profile, duration, token }) {
  const url =
    `https://api.mapbox.com/isochrone/v1/mapbox/${profile}/` +
    `${lng},${lat}` +
    `?contours_minutes=${duration}` +
    `&polygons=true` +
    `&access_token=${token}`;

  const response = await fetch(url);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Mapbox API error (${response.status}): ${text}`);
  }

  return response.json();
}

/**
 * Fetch an isochrone from a third-party transit API.
 * This implementation targets the TravelTime API as the default provider.
 * The response is normalized to GeoJSON FeatureCollection format matching Mapbox output.
 *
 * If no transit API key is configured, falls back to Mapbox driving-traffic
 * as a rough approximation with a warning.
 */
async function fetchTransitIsochrone({
  lng,
  lat,
  duration,
  depart_at,
  transitApiKey,
  mapboxToken,
}) {
  // Fallback: if no transit API key, use Mapbox driving-traffic as proxy
  if (!transitApiKey) {
    console.warn(
      'No TRANSIT_API_KEY configured. Falling back to Mapbox driving-traffic for transit requests.'
    );
    const fallback = await fetchMapboxIsochrone({
      lng,
      lat,
      profile: 'driving-traffic',
      duration,
      token: mapboxToken,
    });
    // Tag the response so the client knows it's a fallback
    fallback._transitFallback = true;
    return fallback;
  }

  // TravelTime API request
  const departureTime = depart_at
    ? `2024-01-15T${depart_at}:00.000Z`
    : '2024-01-15T12:00:00.000Z';

  const body = {
    departure_searches: [
      {
        id: 'isochrone-transit',
        coords: { lat, lng },
        departure_time: departureTime,
        travel_time: duration * 60, // convert minutes to seconds
        transportation: { type: 'public_transport' },
      },
    ],
  };

  const response = await fetch(
    'https://api.traveltimeapp.com/v4/time-map',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': transitApiKey,
        'X-Application-Id': process.env.TRAVELTIME_APP_ID || '',
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Transit API error (${response.status}): ${text}`);
  }

  const data = await response.json();

  // Normalize TravelTime response to GeoJSON FeatureCollection
  const shapes = data.results?.[0]?.shapes || [];
  const coordinates = shapes.map((shape) =>
    shape.shell.map((point) => [point.lng, point.lat])
  );

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          contour: duration,
          color: '#9c27b0',
          opacity: 0.5,
        },
        geometry: {
          type: 'Polygon',
          coordinates: coordinates.length > 0 ? coordinates : [[]],
        },
      },
    ],
  };
}

/**
 * Vercel/Netlify serverless handler.
 */
export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Validate parameters
  const validation = validateParams(req.query);
  if (!validation.valid) {
    return res.status(validation.status).json({ error: validation.error });
  }

  const { lng, lat, profile, duration, depart_at } = validation.params;

  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN;
  if (!mapboxToken) {
    return res.status(500).json({ error: 'Server misconfiguration: missing Mapbox token' });
  }

  try {
    let geojson;

    if (profile === 'transit') {
      geojson = await fetchTransitIsochrone({
        lng,
        lat,
        duration,
        depart_at,
        transitApiKey: process.env.TRANSIT_API_KEY,
        mapboxToken,
      });
    } else {
      geojson = await fetchMapboxIsochrone({
        lng,
        lat,
        profile,
        duration,
        token: mapboxToken,
      });
    }

    return res.status(200).json(geojson);
  } catch (err) {
    console.error('Isochrone proxy error:', err.message);
    return res.status(502).json({ error: `Upstream API error: ${err.message}` });
  }
}

// Export internals for testing
export { validateParams, fetchMapboxIsochrone, fetchTransitIsochrone, NYC_BOUNDS, VALID_PROFILES };
