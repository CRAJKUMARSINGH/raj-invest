import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Shell } from '@vitae/ui';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Shell />
  </StrictMode>,
);
