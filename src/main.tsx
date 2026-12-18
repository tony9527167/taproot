import { Router } from 'wouter-preact';
import { useHashLocation } from 'wouter-preact/use-hash-location';
import { render } from 'preact';
import './index.css';
import { LanguageProvider } from './language';
import { OnlineMetadataProvider } from './onlineMetadata/context';
import { installNavigationGuard } from './navigationGuard';
import { App } from './app.tsx';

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
