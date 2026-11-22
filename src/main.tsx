import { render } from 'preact';
import './index.css';
import { LanguageProvider } from './language';
import { App } from './app.tsx';

render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
  document.getElementById('app')!
);
