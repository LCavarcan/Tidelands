import './ui/theme.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TitleScreen } from './ui/TitleScreen';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TitleScreen />
  </StrictMode>,
);
