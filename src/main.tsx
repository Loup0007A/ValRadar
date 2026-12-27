import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { getSeason } from '@/lib/season';
import '@/styles/global.css';
import '@/styles/biomes.css';

const season = getSeason(new Date());
if (season) document.documentElement.dataset.season = season;

const root = document.getElementById('root');
if (!root) throw new Error('Élément #root introuvable');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
