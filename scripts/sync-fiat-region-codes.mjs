// cspell:ignore mledoze
// Usage: node scripts/sync-fiat-region-codes.mjs
// Regenerate metadata/fiat-region-codes.json from the mledoze/countries dataset.
// It maps each circulating ISO 4217 currency to one representative two-letter
// region code, which the app uses to pick the matching flag in public/flags/.

// TODO: use https://github.com/giant-stone/iso3166/blob/master/gen/ts/iso4217.ts as default data source.

import { readFile, readdir, writeFile } from 'node:fs/promises';

const sourceUrl = 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json';

// ISO 4217 codes that are not circulating national currencies: precious metals,
// funds/index units, bond-market units, test/no-currency, and international bodies.
const nonCirculating = new Set('XAG XAU XPD XPT BOV CHE CHW CLF COU MXV USN UYI UYW XBA XBB XBC XBD XTS XXX XAD XDR XUA XSU'.split(' '));

// Representative region for currencies shared by several countries, and for cases
// where the dataset's first country is not the natural choice. `EU` is a project
// flag code rather than a real cca2. Keep these stable so flags do not drift.
const representativeRegions = {
  AUD: 'AU',
  BWP: 'BW',
  CHF: 'CH',
  CNY: 'CN',
  DKK: 'DK',
  DZD: 'DZ',
  EGP: 'EG',
  EUR: 'EU',
  GBP: 'GB',
  ILS: 'IL',
  INR: 'IN',
  JOD: 'JO',
  JPY: 'JP',
  MAD: 'MA',
  MRU: 'MR',
  NOK: 'NO',
  NZD: 'NZ',
  SGD: 'SG',
  SHP: 'SH',
  USD: 'US',
  XAF: 'CM',
  XCD: 'AG',
  XCG: 'CW',
  XOF: 'SN',
  XPF: 'PF',
  ZAR: 'ZA',
};

// Currencies absent from the dataset that the app still supports (legacy or
// special codes). `ANG`/`SLL`/`ZWL` may remain in older vaults; `CNH`/`VED`/`SVC`
// are recognized codes with no dataset entry.
const aliases = {
  ANG: 'CW',
  CNH: 'HK',
  SLL: 'SL',
  SVC: 'SV',
  VED: 'VE',
  ZWL: 'ZW',
};

// Territory currencies present in the dataset but not tracked by the app.
const excluded = new Set('CKD FOK GGP IMP JEP KID TVD'.split(' '));

const response = await fetch(sourceUrl);
if (!response.ok) {
  throw new Error(`Failed to fetch country dataset (HTTP ${response.status}).`);
}
const countries = await response.json();
if (!Array.isArray(countries) || countries.length === 0) {
  throw new Error('Expected a non-empty country array.');
}

const regionsByCurrency = new Map();
for (const country of countries) {
  const code = country?.cca2;
  const currencies = country?.currencies;
  if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code) || !currencies || typeof currencies !== 'object' || Array.isArray(currencies)) {
    throw new Error('Invalid country record.');
  }

  for (const currency of Object.keys(currencies)) {
    if (nonCirculating.has(currency) || excluded.has(currency)) {
      continue;
    }
    const regions = regionsByCurrency.get(currency) ?? new Set();
    regions.add(code);
    regionsByCurrency.set(currency, regions);
  }
}

const result = {};
for (const [currency, regions] of regionsByCurrency) {
  const representative = representativeRegions[currency];
  if (representative) {
    result[currency] = representative;
  } else if (regions.size === 1) {
    result[currency] = [...regions][0];
  } else {
    throw new Error(`No representative region for ${currency} (${[...regions].join(', ')}). Add one to representativeRegions.`);
  }
}
Object.assign(result, aliases);

const sorted = Object.fromEntries(
  Object.keys(result)
    .sort()
    .map((currency) => [currency, result[currency]])
);

const flags = new Set((await readdir(new URL('../public/flags/', import.meta.url))).filter((file) => file.endsWith('.svg')).map((file) => file.slice(0, -4)));
const missing = Object.entries(sorted)
  .filter(([, region]) => !flags.has(region.toLowerCase()))
  .map(([currency, region]) => `${currency}->${region}`);
if (missing.length > 0) {
  throw new Error(`Missing flag files for: ${missing.join(', ')}.`);
}

const output = new URL('../metadata/fiat-region-codes.json', import.meta.url);
const previous = JSON.parse(await readFile(output, 'utf8'));
await writeFile(output, `${JSON.stringify(sorted, null, 2)}\n`);

const changed = Object.keys({ ...previous, ...sorted }).some((currency) => previous[currency] !== sorted[currency]);
console.log(changed ? `Updated ${Object.keys(sorted).length} fiat region codes.` : `No changes (${Object.keys(sorted).length} fiat region codes).`);
