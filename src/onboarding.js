/**
 * Onboarding tooltip shown on first load.
 * Explains the color scale and basic interactions.
 */

const TOOLTIP_DISMISS_MS = 8000;

/**
 * Show the onboarding tooltip. Auto-dismisses after 8 seconds
 * or on the first map click.
 */
export function showOnboarding() {
  const tooltip = document.createElement('div');
  tooltip.className = 'onboarding-tooltip';
  tooltip.innerHTML = `
    <strong>Hover</strong> over the map to see how far you can travel.
    <strong>Click</strong> to lock a location.
    <br/>
    <span style="color:#2196F3">Blue</span> = closer &nbsp;|&nbsp;
    <span style="color:#9C27B0">Purple</span> = mid &nbsp;|&nbsp;
    <span style="color:#E91E63">Pink</span> = farther
  `;

  document.body.appendChild(tooltip);

  const dismiss = () => {
    tooltip.classList.add('hidden');
    setTimeout(() => tooltip.remove(), 500);
    document.removeEventListener('click', dismiss);
  };

  // Auto-dismiss after 8 seconds
  setTimeout(dismiss, TOOLTIP_DISMISS_MS);

  // Dismiss on first click anywhere
  document.addEventListener('click', dismiss, { once: true });
}
