import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import type { BeforeInstallPromptEvent } from './hooks/usePWAInstall.ts';
import './index.css';

// Capture beforeinstallprompt early so React components never miss the install event
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__deferredPwaPrompt = event as BeforeInstallPromptEvent;
});

// Register PWA service worker for offline caching and Phone/PC installability
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
