import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadSettings } from '../shared/settings.ts';
import { App } from './app.tsx';
import { getActiveTab, getToggleShortcut } from './chrome-api.ts';
import { t } from './i18n.ts';
import './popup.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento ausente: #root');

document.documentElement.lang = t('lang');

const [initialSettings, tab, shortcut] = await Promise.all([
  loadSettings(),
  getActiveTab(),
  getToggleShortcut(),
]);

createRoot(root).render(
  <StrictMode>
    <App initialSettings={initialSettings} tab={tab} shortcut={shortcut} />
  </StrictMode>,
);
