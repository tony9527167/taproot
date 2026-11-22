import { useState } from 'preact/hooks';
import { OverviewView } from './views/OverviewView';
import { AssetsView } from './views/AssetsView';
import { SettingsView } from './views/SettingsView';

import './app.css';

const views = {
  overview: OverviewView,
  assets: AssetsView,
  settings: SettingsView,
};
type View = keyof typeof views;

export function App() {
  const [activeView, setActiveView] = useState<View>('overview');
  const ActiveView = views[activeView];

  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  const thisYear = new Date().getFullYear();

  return (
    <div class="app-shell" data-theme={theme}>
      <aside class="sidebar">
        <h1 class="brand">
          <img src="/favicon.svg" alt="Taproot Logo" />
          <span>Taproot</span>
        </h1>

        <label class="theme-switch">
          <span>Dark mode</span>
          <input
            type="checkbox"
            class="toggle toggle-primary"
            checked={theme === 'dark'}
            onChange={(e) => setTheme(e.currentTarget.checked ? 'dark' : 'light')}
          />
        </label>

        <nav aria-label="main navigation">
          <ul class="menu">
            <li>
              <button type="button" aria-current={activeView == 'overview' ? 'page' : undefined} onClick={() => setActiveView('overview')}>
                Overview
              </button>
            </li>
            <li>
              <button type="button" aria-current={activeView == 'assets' ? 'page' : undefined} onClick={() => setActiveView('assets')}>
                Assets
              </button>
            </li>
            <li>
              <button type="button" aria-current={activeView == 'settings' ? 'page' : undefined} onClick={() => setActiveView('settings')}>
                Settings
              </button>
            </li>
          </ul>
        </nav>
      </aside>

      <main class="main-content">
        <ActiveView />
      </main>

      <footer class="page-footer">
        <p>&copy; {thisYear} Taproot. All rights reserved.</p>
        <p>version 2026.12</p>
      </footer>
    </div>
  );
}
