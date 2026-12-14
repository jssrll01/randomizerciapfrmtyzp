import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/animations.css';
import './styles/components.css';
import './styles/pages.css';
import App from './App';
import { initPwa } from './utils/pwa';
import { installLocks } from './utils/locks';

installLocks();
initPwa();
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
