import mapboxgl from 'mapbox-gl';
import boroughBoundaries from '../data/nyc-borough-boundaries.geojson?raw';

// NYC center coordinates
const NYC_CENTER = [-74.006, 40.7128];
const NYC_ZOOM = 10.5;

// Constrain panning to the NYC metro area
const NYC_MAX_BOUNDS = [
  [-74.35, 40.45], // southwest
  [-73.6, 40.98],  // northeast
];

const MAP_STYLE = 'mapbox://styles/mapbox/light-v11';

const BOROUGH_BOUNDARY_SOURCE = 'borough-boundaries';
const BOROUGH_BOUNDARY_LAYER = 'borough-boundaries-line';

/**
 * Initialize the Mapbox GL JS map.
 * @param {string} containerId - DOM element ID for the map container.
 * @param {string} accessToken - Mapbox access token (passed from proxy or env).
 * @returns {mapboxgl.Map} The initialized map instance.
 */
export function initMap(containerId, accessToken) {
  mapboxgl.accessToken = accessToken;

  const map = new mapboxgl.Map({
    container: containerId,
    style: MAP_STYLE,
    center: NYC_CENTER,
    zoom: NYC_ZOOM,
    maxBounds: NYC_MAX_BOUNDS,
    pitchWithRotate: false,
  });

  // Add navigation controls (zoom +/-)
  map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

  // Add borough boundaries on load
  map.on('load', () => {
    addBoroughBoundaries(map);
  });

  // Set crosshair cursor
  map.getCanvas().style.cursor = 'crosshair';

  return map;
}

/**
 * Add NYC borough boundary lines to the map.
 * @param {mapboxgl.Map} map
 */
function addBoroughBoundaries(map) {
  let geojson;
  try {
    geojson = typeof boroughBoundaries === 'string'
      ? JSON.parse(boroughBoundaries)
      : boroughBoundaries;
  } catch {
    console.warn('Could not parse borough boundary GeoJSON');
    return;
  }

  map.addSource(BOROUGH_BOUNDARY_SOURCE, {
    type: 'geojson',
    data: geojson,
  });

  map.addLayer({
    id: BOROUGH_BOUNDARY_LAYER,
    type: 'line',
    source: BOROUGH_BOUNDARY_SOURCE,
    paint: {
      'line-color': '#555555',
      'line-width': 2,
      'line-opacity': 0.6,
    },
  });
}

export {
  NYC_CENTER,
  NYC_ZOOM,
  NYC_MAX_BOUNDS,
  MAP_STYLE,
  BOROUGH_BOUNDARY_SOURCE,
  BOROUGH_BOUNDARY_LAYER,
  addBoroughBoundaries,
};
