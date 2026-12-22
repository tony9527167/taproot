import { render } from 'preact';
import { Router } from 'wouter-preact';
import { useHashLocation } from 'wouter-preact/use-hash-location';

import './index.css';

import { App } from '@/app/App.tsx';
import { installNavigationGuard } from '@/app/routing/navigationGuard';
import { LanguageProvider } from '@/i18n/language';
import { OnlineMetadataProvider } from '@/onlineMetadata/context';

installNavigationGuard();

render(
  <LanguageProvider>
    <Router hook={useHashLocation}>
      <OnlineMetadataProvider>
        <App />
      </OnlineMetadataProvider>
    </Router>
  </LanguageProvider>,
  document.getElementById('app')!
);
