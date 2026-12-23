import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/600.css';
import '@fontsource/literata/400.css';
import '@fontsource/literata/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './ui/styles/tokens.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Kök DOM düğümü (#root) bulunamadı.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
