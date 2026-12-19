import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Experience from './components/experience/Experience';
import './globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Experience />
  </StrictMode>,
);
