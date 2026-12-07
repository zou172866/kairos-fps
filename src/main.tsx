import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/bl4-kairos.css';
import './styles/fps-hud.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
