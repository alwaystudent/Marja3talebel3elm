import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { BeforeInstallPromptEvent } from './hooks/usePWAInstall';
import './index.css';

// Capture native install prompt as early as possible so React never misses it
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__khizanatDeferredInstallPrompt = event as BeforeInstallPromptEvent;
});

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
