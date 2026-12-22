import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadSettings } from '../shared/settings.ts';
import { App } from './app.tsx';
import { getActiveTabStatus, getToggleShortcut } from './chrome-api.ts';
import { t } from './i18n.ts';
import './popup.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento ausente: #root');

document.documentElement.lang = t('lang');

const { version, version_name } = chrome.runtime.getManifest();
const [initialSettings, status, shortcut] = await Promise.all([
  loadSettings(),
  getActiveTabStatus(),
  getToggleShortcut(),
]);

createRoot(root).render(
  <StrictMode>
    <App
      initialSettings={initialSettings}
      status={status}
      shortcut={shortcut}
      version={version_name ?? version}
    />
  </StrictMode>,
);
