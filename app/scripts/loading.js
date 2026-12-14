'use strict';

const loadingScreen = (() => {
  const screen = document.getElementById('loading-screen');
  const spinner = document.getElementById('loading-spinner');
  const error = document.getElementById('loading-error');
  const message = document.getElementById('loading-error-message');
  const reloadButton = document.getElementById('loading-reload');

  function handleError(event) {
    if (!screen.classList.contains('active')) return;

    // only show the first error
    if (message.innerText.length > 0) return;

    const text = event.error && event.error.message || event.reason && event.reason.message || event.message;
    if (text === 'ResizeObserver loop completed with undelivered notifications.') return;

    const maxLength = 100;
    message.innerText = text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
    spinner.classList.add('hidden');
    error.classList.remove('hidden');
    reloadButton.focus();
  }

  function show() {
    message.innerText = '';
    spinner.classList.remove('hidden');
    error.classList.add('hidden');
    screen.classList.add('active');
  }

  function hide() {
    screen.classList.remove('active');
  }

  reloadButton.addEventListener('click', () => location.reload());
  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleError);

  return {
    show,
    hide,
  }
})();
