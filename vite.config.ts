import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

import tailwindcss from '@tailwindcss/vite';
import { appName } from './src/brand.ts';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'app-title',
      transformIndexHtml(html) {
        return html.replace('%APP_NAME%', appName);
      },
    },
    preact(),
    tailwindcss(),
  ],
});
