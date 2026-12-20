/// <reference types="node" />
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { cryptoIconSource } from './CryptoIcon';
import { cryptocurrencyCatalog } from '../../models/cryptocurrencyCatalog';

const publicFile = (source: string) => resolve(import.meta.dirname, '../../../public', source.slice(1));

it('maps every built-in cryptocurrency to a bundled icon', () => {
  for (const code of Object.keys(cryptocurrencyCatalog)) {
    const source = cryptoIconSource(code);

    expect(source).toBe(`/crypto-icons/${code.toLowerCase()}.svg`);
    expect(existsSync(publicFile(source))).toBe(true);
  }
});

it('maps custom codes and falls back to the generic icon', () => {
  expect(cryptoIconSource('_:FOO')).toBe('/crypto-icons/foo.svg');
  expect(cryptoIconSource('_:')).toBe('/crypto-icons/generic.svg');
  expect(cryptoIconSource('bad/code')).toBe('/crypto-icons/generic.svg');
  expect(existsSync(publicFile('/crypto-icons/generic.svg'))).toBe(true);
});
