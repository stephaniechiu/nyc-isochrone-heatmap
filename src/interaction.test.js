import { jest } from '@jest/globals';

// Mock dependencies
jest.unstable_mockModule('./isochrone-service.js', () => ({
  fetchIsochrone: jest.fn(),
  cancelActiveRequest: jest.fn(),
}));

jest.unstable_mockModule('./overlay.js', () => ({
  updateOverlay: jest.fn(),
  clearOverlay: jest.fn(),
}));

jest.unstable_mockModule('./ui-feedback.js', () => ({
  showLoading: jest.fn(),
  hideLoading: jest.fn(),
  showError: jest.fn(),
}));

const { initInteraction, getState, unlockAndReturnToHover, onModeChange, state } =
  await import('./interaction.js');
const { fetchIsochrone, cancelActiveRequest } = await import('./isochrone-service.js');
const { updateOverlay, clearOverlay } = await import('./overlay.js');

describe('interaction state', () => {
  test('default mode is hover', () => {
    const s = getState();
    expect(s.mode).toBe('hover');
  });

  test('default locked coordinates are null', () => {
    const s = getState();
    expect(s.lockedLng).toBeNull();
    expect(s.lockedLat).toBeNull();
  });
});

describe('unlockAndReturnToHover', () => {
  beforeEach(() => {
    // Simulate locked state
    state.mode = 'locked';
    state.lockedLng = -73.985;
    state.lockedLat = 40.748;
  });

  afterEach(() => {
    state.mode = 'hover';
    state.lockedLng = null;
    state.lockedLat = null;
  });

  test('sets mode back to hover', () => {
    unlockAndReturnToHover();
    expect(getState().mode).toBe('hover');
  });

  test('clears locked coordinates', () => {
    unlockAndReturnToHover();
    const s = getState();
    expect(s.lockedLng).toBeNull();
    expect(s.lockedLat).toBeNull();
  });

  test('cancels active request', () => {
    unlockAndReturnToHover();
    expect(cancelActiveRequest).toHaveBeenCalled();
  });
});

describe('onModeChange', () => {
  test('registers and fires callback', () => {
    const cb = jest.fn();
    onModeChange(cb);

    // Trigger unlock which fires the callback
    state.mode = 'locked';
    unlockAndReturnToHover();

    expect(cb).toHaveBeenCalledWith('hover', null);
  });
});
