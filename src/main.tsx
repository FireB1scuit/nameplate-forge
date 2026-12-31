import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerFonts } from './fontfaces';
import { App } from './ui/App';
import './toolbox/theme.css';
import './toolbox/toolbox.js';
import './ui/styles.css';

registerFonts();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// works offline once visited; not in development, so changes are never served stale
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  addEventListener('load', () => void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
