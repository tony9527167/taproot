import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tsEsLint from 'typescript-eslint';

export default defineConfig([
  {
    ignores: ['dist/**'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tsEsLint.configs.recommended],
    rules: {
      curly: ['error', 'all'],
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { args: 'all' }],
    },
  },
]);
