import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Space from './components/Space';
import './globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Space />
  </StrictMode>,
);
