/**
 * Isochrone overlay rendering on the Mapbox map.
 * Renders GeoJSON polygons with a blue-purple-pink gradient.
 */

const ISOCHRONE_SOURCE = 'isochrone-source';
const ISOCHRONE_FILL_LAYER = 'isochrone-fill';
const ISOCHRONE_OUTLINE_LAYER = 'isochrone-outline';

// Blue-purple-pink color palette
const COLORS = {
  blue: '#2196F3',
  purple: '#9C27B0',
  pink: '#E91E63',
};

/**
 * Add or update the isochrone overlay on the map.
 * If the source/layer doesn't exist yet, creates them.
 * If it already exists, updates the source data.
 *
 * @param {mapboxgl.Map} map - The Mapbox map instance.
 * @param {object} geojson - GeoJSON FeatureCollection from the isochrone API.
 */
export function updateOverlay(map, geojson) {
  if (!map || !geojson) return;

  const source = map.getSource(ISOCHRONE_SOURCE);

  if (source) {
    // Update existing source data
    source.setData(geojson);
  } else {
    // Create source and layers for the first time
    map.addSource(ISOCHRONE_SOURCE, {
      type: 'geojson',
      data: geojson,
    });

    // Filled polygon layer
    map.addLayer({
      id: ISOCHRONE_FILL_LAYER,
      type: 'fill',
      source: ISOCHRONE_SOURCE,
      paint: {
        'fill-color': buildColorExpression(geojson),
        'fill-opacity': 0.5,
      },
    });

    // Outline layer
    map.addLayer({
      id: ISOCHRONE_OUTLINE_LAYER,
      type: 'line',
      source: ISOCHRONE_SOURCE,
      paint: {
        'line-color': COLORS.purple,
        'line-width': 1.5,
        'line-opacity': 0.7,
      },
    });
  }
}

/**
 * Build a data-driven fill-color expression based on the contour values
 * in the GeoJSON features. Maps contour minutes to the blue-purple-pink palette.
 *
 * If the GeoJSON has multiple contours (e.g., 10, 20, 30), each gets a color.
 * If there's only one feature, it uses purple as the default.
 *
 * @param {object} geojson - GeoJSON FeatureCollection.
 * @returns {Array|string} Mapbox style expression or single color.
 */
function buildColorExpression(geojson) {
  const features = geojson?.features || [];

  if (features.length <= 1) {
    return COLORS.purple;
  }

  // Sort contours by value (ascending = innermost first)
  const contours = features
    .map((f) => f.properties?.contour)
    .filter((c) => c != null)
    .sort((a, b) => a - b);

  if (contours.length === 0) {
    return COLORS.purple;
  }

  // Build a step expression: blue → purple → pink
  const colorScale = [COLORS.blue, COLORS.purple, COLORS.pink];
  const stops = [];

  contours.forEach((contour, i) => {
    const colorIndex = Math.min(
      Math.floor((i / contours.length) * colorScale.length),
      colorScale.length - 1
    );
    stops.push(contour, colorScale[colorIndex]);
  });

  return ['step', ['get', 'contour'], COLORS.blue, ...stops];
}

/**
 * Remove the isochrone overlay from the map.
 * @param {mapboxgl.Map} map - The Mapbox map instance.
 */
export function clearOverlay(map) {
  if (!map) return;

  if (map.getLayer(ISOCHRONE_OUTLINE_LAYER)) {
    map.removeLayer(ISOCHRONE_OUTLINE_LAYER);
  }
  if (map.getLayer(ISOCHRONE_FILL_LAYER)) {
    map.removeLayer(ISOCHRONE_FILL_LAYER);
  }
  if (map.getSource(ISOCHRONE_SOURCE)) {
    map.removeSource(ISOCHRONE_SOURCE);
  }
}

export {
  ISOCHRONE_SOURCE,
  ISOCHRONE_FILL_LAYER,
  ISOCHRONE_OUTLINE_LAYER,
  COLORS,
  buildColorExpression,
};
