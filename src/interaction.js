/**
 * Interaction manager for hover and click modes.
 * Handles debounced hover, click-to-lock, mode transitions,
 * and recomputation when controls change.
 */

import { fetchIsochrone, cancelActiveRequest } from './isochrone-service.js';
import { updateOverlay, clearOverlay } from './overlay.js';
import { showLoading, hideLoading, showError } from './ui-feedback.js';

// ===== State =====
const state = {
  mode: 'hover', // 'hover' | 'locked'
  lockedLng: null,
  lockedLat: null,
  lastOverlayLng: null,
  lastOverlayLat: null,
};

let debounceTimer = null;
const DEBOUNCE_MS = 250;

// Reference to controls so we can read current values
let controlsRef = null;
let mapRef = null;

// Callback to update the mode indicator in the control panel
let onModeChangeCallback = null;

/**
 * Initialize interaction handlers on the map.
 * @param {mapboxgl.Map} map - The Mapbox map instance.
 * @param {object} controls - Controls object with getValues() method.
 */
export function initInteraction(map, controls) {
  mapRef = map;
  controlsRef = controls;

  // Hover handler (debounced)
  map.on('mousemove', handleMouseMove);

  // Click handler (locks the isochrone)
  map.on('click', handleClick);

  // Escape key returns to hover mode
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.mode === 'locked') {
      unlockAndReturnToHover();
    }
  });

  // Listen for control changes
  controls.onChange(() => {
    handleControlChange();
  });
}

/**
 * Register a callback for mode changes (used by controls to update the indicator).
 */
export function onModeChange(callback) {
  onModeChangeCallback = callback;
}

/**
 * Handle mouse move events with debounce.
 * Only active in hover mode.
 */
function handleMouseMove(e) {
  if (state.mode === 'locked') return;

  const { lng, lat } = e.lngLat;

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    computeAndRender(lng, lat);
  }, DEBOUNCE_MS);
}

/**
 * Handle click events — lock the isochrone at the clicked point.
 */
function handleClick(e) {
  const { lng, lat } = e.lngLat;

  clearTimeout(debounceTimer);
  cancelActiveRequest();

  state.mode = 'locked';
  state.lockedLng = lng;
  state.lockedLat = lat;

  if (onModeChangeCallback) {
    onModeChangeCallback(state.mode, { lng, lat });
  }

  computeAndRender(lng, lat);
}

/**
 * Unlock and return to hover mode.
 */
export function unlockAndReturnToHover() {
  state.mode = 'hover';
  state.lockedLng = null;
  state.lockedLat = null;

  cancelActiveRequest();
  clearOverlay(mapRef);

  if (onModeChangeCallback) {
    onModeChangeCallback(state.mode, null);
  }
}

/**
 * Handle control changes (transport mode, time, duration).
 * If locked, recompute for the locked point. If hovering, the next
 * mousemove will use the new values automatically.
 */
function handleControlChange() {
  if (state.mode === 'locked' && state.lockedLng != null) {
    computeAndRender(state.lockedLng, state.lockedLat);
  }
}

/**
 * Compute an isochrone and render the overlay.
 */
async function computeAndRender(lng, lat) {
  if (!controlsRef) return;

  const { transportMode, timeOfDay, duration } = controlsRef.getValues();

  showLoading();

  try {
    const geojson = await fetchIsochrone(
      lng,
      lat,
      transportMode,
      duration,
      timeOfDay
    );

    state.lastOverlayLng = lng;
    state.lastOverlayLat = lat;

    updateOverlay(mapRef, geojson);
  } catch (err) {
    if (err.name === 'AbortError') {
      // Request was intentionally canceled — ignore
      return;
    }
    console.error('Isochrone fetch failed:', err);
    showError('Could not load travel time data. Please try again.');
  } finally {
    hideLoading();
  }
}

/**
 * Get the current interaction state (for testing/debugging).
 */
export function getState() {
  return { ...state };
}

export { state, DEBOUNCE_MS };
