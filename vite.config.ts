import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';

import tailwindcss from '@tailwindcss/vite';
import { appName } from './src/app/brand.ts';

// https://vite.dev/config/
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    {
      name: 'app-title',
      transformIndexHtml(html) {
        return html.replaceAll('%APP_NAME%', appName);
      },
    },
    preact(),
    tailwindcss(),
  ],
  // Vault tests derive PBKDF2 keys (600k iterations); allow headroom under parallel load.
  test: { testTimeout: 15000 },
});
