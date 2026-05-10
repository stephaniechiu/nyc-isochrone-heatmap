/**
 * Control panel: transportation mode, time of day, duration slider, mode indicator.
 * Builds the DOM, manages state, and fires callbacks on changes.
 */

import { onModeChange, unlockAndReturnToHover } from './interaction.js';

// ===== Options =====
const TRANSPORT_OPTIONS = ['Walking', 'Biking', 'Car', 'Subway'];
const TIME_OPTIONS = [
  'Morning Rush (7–9 AM)',
  'Midday (11 AM–1 PM)',
  'Evening Rush (5–7 PM)',
  'Late Night (10 PM–12 AM)',
];

const DURATION_MIN = 5;
const DURATION_MAX = 60;
const DURATION_STEP = 5;
const DURATION_DEFAULT = 15;

const TRANSPORT_DEFAULT = 'Walking';
const TIME_DEFAULT = 'Midday (11 AM–1 PM)';

// ===== State =====
let changeCallbacks = [];

/**
 * Initialize the control panel inside the given container element.
 * @param {HTMLElement} container - The #controls element.
 * @returns {object} Controls API with getValues() and onChange().
 */
export function initControls(container) {
  if (!container) {
    throw new Error('Controls container element not found');
  }

  // ---- Transportation Mode ----
  const transportGroup = createControlGroup('Transportation');
  const transportSelect = document.createElement('select');
  transportSelect.id = 'transport-mode';
  TRANSPORT_OPTIONS.forEach((opt) => {
    const option = document.createElement('option');
    option.value = opt;
    option.textContent = opt;
    if (opt === TRANSPORT_DEFAULT) option.selected = true;
    transportSelect.appendChild(option);
  });
  transportGroup.appendChild(transportSelect);

  // ---- Time of Day ----
  const timeGroup = createControlGroup('Time of Day');
  const timeSelect = document.createElement('select');
  timeSelect.id = 'time-of-day';
  TIME_OPTIONS.forEach((opt) => {
    const option = document.createElement('option');
    option.value = opt;
    option.textContent = opt;
    if (opt === TIME_DEFAULT) option.selected = true;
    timeSelect.appendChild(option);
  });
  timeGroup.appendChild(timeSelect);

  // ---- Duration Slider ----
  const durationGroup = createControlGroup('Duration');
  const sliderRow = document.createElement('div');
  sliderRow.className = 'slider-row';

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.id = 'duration-slider';
  slider.min = String(DURATION_MIN);
  slider.max = String(DURATION_MAX);
  slider.step = String(DURATION_STEP);
  slider.value = String(DURATION_DEFAULT);

  const sliderLabel = document.createElement('span');
  sliderLabel.className = 'slider-value';
  sliderLabel.textContent = `${DURATION_DEFAULT} min`;

  slider.addEventListener('input', () => {
    sliderLabel.textContent = `${slider.value} min`;
    fireChange();
  });

  sliderRow.appendChild(slider);
  sliderRow.appendChild(sliderLabel);
  durationGroup.appendChild(sliderRow);

  // ---- Mode Indicator ----
  const modeIndicator = document.createElement('div');
  modeIndicator.className = 'mode-indicator';

  const modeLabel = document.createElement('span');
  modeLabel.className = 'mode-label';
  modeLabel.textContent = 'Hover Mode';

  const clearBtn = document.createElement('button');
  clearBtn.className = 'clear-btn';
  clearBtn.textContent = 'Clear';
  clearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockAndReturnToHover();
  });

  modeIndicator.appendChild(modeLabel);
  modeIndicator.appendChild(clearBtn);

  // ---- Loading Indicator ----
  const loadingIndicator = document.createElement('div');
  loadingIndicator.className = 'loading-indicator';
  loadingIndicator.innerHTML = '<div class="spinner"></div><span>Loading...</span>';

  // ---- Legend ----
  const legend = document.createElement('div');
  legend.className = 'legend';
  legend.innerHTML =
    '<span>Closer</span><div class="legend-bar"></div><span>Farther</span>';

  // ---- Assemble ----
  container.appendChild(transportGroup);
  container.appendChild(timeGroup);
  container.appendChild(durationGroup);
  container.appendChild(modeIndicator);
  container.appendChild(loadingIndicator);
  container.appendChild(legend);

  // ---- Change listeners ----
  transportSelect.addEventListener('change', fireChange);
  timeSelect.addEventListener('change', fireChange);

  // ---- Register mode change listener ----
  onModeChange((mode, coords) => {
    if (mode === 'locked' && coords) {
      modeIndicator.classList.add('locked');
      modeLabel.textContent = `Locked (${coords.lng.toFixed(3)}, ${coords.lat.toFixed(3)})`;
    } else {
      modeIndicator.classList.remove('locked');
      modeLabel.textContent = 'Hover Mode';
    }
  });

  // ---- Public API ----
  const controls = {
    /**
     * Get current values from all controls.
     */
    getValues() {
      return {
        transportMode: transportSelect.value,
        timeOfDay: timeSelect.value,
        duration: parseInt(slider.value, 10),
      };
    },

    /**
     * Register a callback fired whenever any control changes.
     * @param {Function} callback
     */
    onChange(callback) {
      changeCallbacks.push(callback);
    },
  };

  return controls;
}

// ===== Helpers =====

function createControlGroup(labelText) {
  const group = document.createElement('div');
  group.className = 'control-group';
  const label = document.createElement('label');
  label.textContent = labelText;
  group.appendChild(label);
  return group;
}

function fireChange() {
  changeCallbacks.forEach((cb) => cb());
}

export {
  TRANSPORT_OPTIONS,
  TIME_OPTIONS,
  DURATION_MIN,
  DURATION_MAX,
  DURATION_STEP,
  DURATION_DEFAULT,
  TRANSPORT_DEFAULT,
  TIME_DEFAULT,
};
