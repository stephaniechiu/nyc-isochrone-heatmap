/**
 * @jest-environment jsdom
 */

import { jest } from '@jest/globals';

// Mock the interaction module since controls imports from it
jest.unstable_mockModule('./interaction.js', () => ({
  onModeChange: jest.fn(),
  unlockAndReturnToHover: jest.fn(),
}));

const { initControls, TRANSPORT_OPTIONS, TIME_OPTIONS, DURATION_DEFAULT, TRANSPORT_DEFAULT, TIME_DEFAULT } =
  await import('./controls.js');
const { onModeChange, unlockAndReturnToHover } = await import('./interaction.js');

describe('initControls', () => {
  let container;
  let controls;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'controls';
    document.body.appendChild(container);
    controls = initControls(container);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('throws if container is null', () => {
    expect(() => initControls(null)).toThrow(/container element not found/);
  });

  test('renders transport dropdown with all options', () => {
    const select = container.querySelector('#transport-mode');
    expect(select).not.toBeNull();
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).toEqual(TRANSPORT_OPTIONS);
  });

  test('transport dropdown defaults to Walking', () => {
    const select = container.querySelector('#transport-mode');
    expect(select.value).toBe(TRANSPORT_DEFAULT);
  });

  test('renders time-of-day dropdown with all options', () => {
    const select = container.querySelector('#time-of-day');
    expect(select).not.toBeNull();
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).toEqual(TIME_OPTIONS);
  });

  test('time-of-day dropdown defaults to Midday', () => {
    const select = container.querySelector('#time-of-day');
    expect(select.value).toBe(TIME_DEFAULT);
  });

  test('renders duration slider with correct attributes', () => {
    const slider = container.querySelector('#duration-slider');
    expect(slider).not.toBeNull();
    expect(slider.min).toBe('5');
    expect(slider.max).toBe('60');
    expect(slider.step).toBe('5');
    expect(slider.value).toBe(String(DURATION_DEFAULT));
  });

  test('slider label shows default value', () => {
    const label = container.querySelector('.slider-value');
    expect(label.textContent).toBe(`${DURATION_DEFAULT} min`);
  });

  test('slider label updates on input', () => {
    const slider = container.querySelector('#duration-slider');
    const label = container.querySelector('.slider-value');
    slider.value = '45';
    slider.dispatchEvent(new Event('input'));
    expect(label.textContent).toBe('45 min');
  });

  test('getValues returns current control state', () => {
    const values = controls.getValues();
    expect(values).toEqual({
      transportMode: TRANSPORT_DEFAULT,
      timeOfDay: TIME_DEFAULT,
      duration: DURATION_DEFAULT,
    });
  });

  test('getValues reflects changed transport mode', () => {
    const select = container.querySelector('#transport-mode');
    select.value = 'Subway';
    select.dispatchEvent(new Event('change'));
    expect(controls.getValues().transportMode).toBe('Subway');
  });

  test('onChange callback fires when transport mode changes', () => {
    const cb = jest.fn();
    controls.onChange(cb);
    const select = container.querySelector('#transport-mode');
    select.value = 'Car';
    select.dispatchEvent(new Event('change'));
    expect(cb).toHaveBeenCalled();
  });

  test('onChange callback fires when time of day changes', () => {
    const cb = jest.fn();
    controls.onChange(cb);
    const select = container.querySelector('#time-of-day');
    select.value = 'Late Night (10 PM–12 AM)';
    select.dispatchEvent(new Event('change'));
    expect(cb).toHaveBeenCalled();
  });

  test('onChange callback fires when slider changes', () => {
    const cb = jest.fn();
    controls.onChange(cb);
    const slider = container.querySelector('#duration-slider');
    slider.value = '30';
    slider.dispatchEvent(new Event('input'));
    expect(cb).toHaveBeenCalled();
  });

  test('mode indicator shows Hover Mode by default', () => {
    const label = container.querySelector('.mode-label');
    expect(label.textContent).toBe('Hover Mode');
  });

  test('clear button is present', () => {
    const btn = container.querySelector('.clear-btn');
    expect(btn).not.toBeNull();
    expect(btn.textContent).toBe('Clear');
  });

  test('registers a mode change callback', () => {
    expect(onModeChange).toHaveBeenCalled();
  });

  test('renders legend', () => {
    const legend = container.querySelector('.legend');
    expect(legend).not.toBeNull();
  });

  test('renders loading indicator', () => {
    const loading = container.querySelector('.loading-indicator');
    expect(loading).not.toBeNull();
  });
});
