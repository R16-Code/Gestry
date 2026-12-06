import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { IslandWindowApp } from './components/IslandWindowApp';
import { isIslandWindow } from './platform/tauriBridge';

const rootEl = document.getElementById('root')!;

createRoot(rootEl).render(
  <StrictMode>
    {isIslandWindow() ? <IslandWindowApp /> : <App />}
  </StrictMode>
);
