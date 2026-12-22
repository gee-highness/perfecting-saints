// index.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Global network status
export const isOnline = navigator.onLine;
console.log(`[Index] Initial online status: ${isOnline}`);

// Listen for network status changes
window.addEventListener('online', () => {
  console.log('[Index] App came online');
});

window.addEventListener('offline', () => {
  console.log('[Index] App went offline');
});

console.log('[Index] Main script executing...');
if ((window as any).logToInitialLoader) {
  (window as any).logToInitialLoader('Main script executing...');
}

// Improved Service Worker Registration - Register immediately, don't wait for load
const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    try {
      console.log('[Index] Service Worker API is available.');

      // Check if already controlled
      if (navigator.serviceWorker.controller) {
        console.log('[Index] Service Worker already active and controlling the page');
        return navigator.serviceWorker.ready;
      }

      console.log('[Index] Registering Service Worker...');
      const swBase = import.meta.env.BASE_URL || '/bible/';
      const registration = await navigator.serviceWorker.register(swBase + 'service-worker.js', {
        scope: swBase,
        updateViaCache: 'none'
      });

      console.log('[Index] Service Worker registered successfully:', registration);

      // Handle updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            console.log(`[Index] Service Worker state: ${newWorker.state}`);
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('[Index] New Service Worker installed, ready to activate');
              // Optional: Show update notification
              if ((window as any).logToInitialLoader) {
                (window as any).logToInitialLoader('New version available!');
              }
            }
          });
        }
      });

      // Wait for the service worker to be ready
      await navigator.serviceWorker.ready;
      console.log('[Index] Service Worker ready and controlling the page');

      return registration;
    } catch (registrationError) {
      console.error('[Index] Service Worker registration failed: ', registrationError);
      if ((window as any).logToInitialLoader) {
        (window as any).logToInitialLoader('Continuing without Service Worker.');
      }
      return null;
    }
  } else {
    console.warn('[Index] Service Worker API not available.');
    return null;
  }
};

// Start the application
const startApp = async () => {
  console.log('[Index] Starting application initialization...');

  // Register service worker in parallel with app startup
  const swPromise = registerServiceWorker();

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    console.error('[Index] CRITICAL ERROR: Root element not found!');

    const fallbackElement = document.createElement('div');
    fallbackElement.innerHTML = `
      <div style="padding: 2rem; text-align: center; font-family: system-ui;">
        <h1>Bible Reader</h1>
        <p>Unable to start application. Please refresh the page.</p>
      </div>
    `;
    document.body.appendChild(fallbackElement);
    throw new Error("Could not find root element to mount to");
  }

  console.log('[Index] Root element #root found.');
  if ((window as any).logToInitialLoader) {
    (window as any).logToInitialLoader('Root element found.');
  }

  console.log('[Index] Preparing to mount React application...');
  if ((window as any).logToInitialLoader) {
    (window as any).logToInitialLoader('Mounting React application...');
  }

  try {
    const root = ReactDOM.createRoot(rootElement);
    root.render(<App />);
    console.log('[Index] React application mount command issued.');

    // Wait for service worker registration
    await swPromise;

    // Hide loader when both React and Service Worker are ready
    setTimeout(() => {
      if ((window as any).hideInitialLoader) {
        (window as any).hideInitialLoader();
      }
      console.log('[Index] Initial loader hidden');
    }, 300);

  } catch (error) {
    console.error('[Index] Failed to mount React app:', error);

    // Show fallback content if React fails
    rootElement.innerHTML = `
      <div style="padding: 2rem; max-width: 600px; margin: 0 auto;">
        <h1 style="color: var(--accent-color); margin-bottom: 1rem;">Bible Reader</h1>
        <div style="background: var(--surface-color); padding: 1.5rem; border-radius: 8px;">
          <p style="margin-bottom: 1rem;">The app is having trouble loading. This might be because:</p>
          <ul style="margin-bottom: 1rem; padding-left: 1.5rem;">
            <li>You're offline and content isn't cached</li>
            <li>There's a temporary connection issue</li>
            <li>The app needs to be refreshed</li>
          </ul>
          <button onclick="window.location.reload()" style="background: var(--accent-color); color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
            Refresh App
          </button>
        </div>
      </div>
    `;

    if ((window as any).hideInitialLoader) {
      (window as any).hideInitialLoader();
    }
  }
};

// Start the app immediately
startApp().catch(console.error);