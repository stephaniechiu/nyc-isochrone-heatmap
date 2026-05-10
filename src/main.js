import { initMap } from './map.js';
import { initControls } from './controls.js';
import { initInteraction } from './interaction.js';
import { showOnboarding } from './onboarding.js';

// In production the token is only used server-side via the proxy.
// For the Mapbox GL JS map tiles we still need a public token for rendering.
// This is a publishable token scoped to map tile loading only.
const MAPBOX_PUBLIC_TOKEN =
  import.meta.env.VITE_MAPBOX_PUBLIC_TOKEN || 'YOUR_MAPBOX_PUBLIC_TOKEN';

const map = initMap('map', MAPBOX_PUBLIC_TOKEN);

map.on('load', () => {
  const controls = initControls(document.getElementById('controls'));
  initInteraction(map, controls);
  showOnboarding();
});
