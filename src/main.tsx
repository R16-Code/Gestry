import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { isIslandWindow } from './platform/tauriBridge';

const App = lazy(() => import('./App'));
const IslandWindowApp = lazy(() =>
  import('./components/IslandWindowApp').then((m) => ({ default: m.IslandWindowApp }))
);

const rootEl = document.getElementById('root')!;

createRoot(rootEl).render(
  <StrictMode>
    <Suspense fallback={null}>{isIslandWindow() ? <IslandWindowApp /> : <App />}</Suspense>
  </StrictMode>
);
