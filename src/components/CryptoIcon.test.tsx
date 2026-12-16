/// <reference types="node" />
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { cryptoIconSource } from './CryptoIcon';
import { cryptoCatalog } from '../models/cryptoCatalog';

const publicFile = (source: string) => resolve(import.meta.dirname, '../../public', source.slice(1));

it('maps every built-in cryptocurrency to a bundled icon', () => {
  for (const code of Object.keys(cryptoCatalog)) {
    const source = cryptoIconSource(code);

    expect(source).toBe(`/cryptoicons/${code.toLowerCase()}.svg`);
    expect(existsSync(publicFile(source))).toBe(true);
  }
});

it('maps custom codes and falls back to the generic icon', () => {
  expect(cryptoIconSource('custom:FOO')).toBe('/cryptoicons/foo.svg');
  expect(cryptoIconSource('custom:')).toBe('/cryptoicons/generic.svg');
  expect(cryptoIconSource('bad/code')).toBe('/cryptoicons/generic.svg');
  expect(existsSync(publicFile('/cryptoicons/generic.svg'))).toBe(true);
});
