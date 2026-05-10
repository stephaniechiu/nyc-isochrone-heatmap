/**
 * UI feedback utilities: loading indicator, error toasts.
 */

/**
 * Show the loading indicator in the control panel.
 */
export function showLoading() {
  const el = document.querySelector('.loading-indicator');
  if (el) el.classList.add('active');
}

/**
 * Hide the loading indicator.
 */
export function hideLoading() {
  const el = document.querySelector('.loading-indicator');
  if (el) el.classList.remove('active');
}

/**
 * Show a toast notification at the bottom of the screen.
 * Auto-dismisses after 4 seconds.
 * @param {string} message - The message to display.
 * @param {'info'|'error'} type - Toast type.
 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  // Auto-dismiss after 4 seconds
  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease forwards';
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 4000);
}

/**
 * Show an error toast.
 * @param {string} message
 */
export function showError(message) {
  showToast(message, 'error');
}
