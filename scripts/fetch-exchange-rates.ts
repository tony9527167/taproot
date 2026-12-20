// cspell:ignore fawazahmed
import type { ExchangeRateEntry } from '../src/finance/customExchangeRates';
import { cryptoRates, fiatRates } from '../src/finance/exchange-rates';
import { formatUpdatedAtUtc, validateUpdatedAtUtc } from '../src/finance/updatedAtUtc';
import { decodeMetadataResponse } from '../src/onlineMetadata/model';

export interface ExchangeRatesDocument {
  updatedAtUtc: string;
  fiatCurrenciesRates: ExchangeRateEntry[];
  cryptocurrenciesRates: ExchangeRateEntry[];
}

export interface FetchExchangeRatesOptions {
  fetchImpl?: typeof fetch;
  now?: Date;
  timeoutMs?: number;
}

export interface FetchExchangeRatesResult {
  document: ExchangeRatesDocument;
  sourceUrl: string;
  failures: readonly string[];
}

const quoteBase = 2;
const defaultTimeoutMs = 20_000;
const candidateDayOffsets = [0, -1, -2];

/** Every built-in fiat code except the fixed USD base needs a fresh quote. */
export const requiredFiatRateCodes: readonly string[] = Object.keys(fiatRates)
  .filter((code) => code !== 'USD')
  .sort();

/** Every built-in cryptocurrency code needs a fresh quote. */
export const requiredCryptoRateCodes: readonly string[] = Object.keys(cryptoRates).sort();

/** All published quote codes, fiat and crypto together. */
export const requiredRateCodes: readonly string[] = [...requiredFiatRateCodes, ...requiredCryptoRateCodes].sort();

/** Dated currency-api snapshots, primary CDN first and the currency-api mirror second. */
export function exchangeRateSourceUrls(date: string): readonly string[] {
  return [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.json`,
    `https://${date}.currency-api.pages.dev/v1/currencies/usd.json`,
  ];
}

export function candidateRateDates(now: Date): string[] {
  return candidateDayOffsets.map((offset) => new Date(now.getTime() + offset * 86_400_000).toISOString().slice(0, 10));
}

function expectRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Expected ${label} object.`);
  }
  return value as Record<string, unknown>;
}

/** Shift the decimal point by `places` without floating-point rounding, then drop insignificant zeros. */
function quotePerHundredUsd(value: unknown, code: string): string {
  const source = typeof value === 'number' && Number.isFinite(value) ? String(value) : typeof value === 'string' ? value.trim() : '';
  const match = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(source);
  if (!match) {
    throw new Error(`Invalid ${code} rate.`);
  }

  const fraction = match[2] ?? '';
  const exponent = Number(match[3] ?? '0') - fraction.length + quoteBase;
  const digits = (match[1] + fraction).replace(/^0+/, '');
  if (!digits) {
    throw new Error(`Invalid ${code} rate.`);
  }

  const point = digits.length + exponent;
  let quote: string;
  if (point <= 0) {
    quote = `0.${'0'.repeat(-point)}${digits}`;
  } else if (point >= digits.length) {
    quote = `${digits}${'0'.repeat(point - digits.length)}`;
  } else {
    quote = `${digits.slice(0, point)}.${digits.slice(point)}`;
  }
  return quote.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

function collectQuotes(usd: Record<string, unknown>, codes: readonly string[]): ExchangeRateEntry[] {
  return codes.map((code) => {
    const raw = usd[code.toLowerCase()];
    if (raw === undefined) {
      throw new Error(`Missing exchange rate: ${code}.`);
    }
    return { code, rate: quotePerHundredUsd(raw, code) };
  });
}

/** Convert a dated currency-api USD snapshot into the online metadata envelope consumed by the app. */
export function buildExchangeRatesDocument(payload: unknown, expectedDate: string, updatedAtUtc: string): ExchangeRatesDocument {
  validateUpdatedAtUtc(updatedAtUtc);

  const envelope = expectRecord(payload, 'payload');
  if (envelope.date !== expectedDate) {
    throw new Error(`Unexpected rate date: expected ${expectedDate}.`);
  }

  const usd = expectRecord(envelope.usd, 'usd');
  const document: ExchangeRatesDocument = {
    updatedAtUtc,
    fiatCurrenciesRates: collectQuotes(usd, requiredFiatRateCodes),
    cryptocurrenciesRates: collectQuotes(usd, requiredCryptoRateCodes),
  };
  decodeMetadataResponse('fiatCurrenciesRates', document, true);
  decodeMetadataResponse('cryptocurrenciesRates', document, true);
  return document;
}

export function formatExchangeRatesFile(document: ExchangeRatesDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

async function downloadJson(url: string, fetchImpl: typeof fetch, timeoutMs: number): Promise<unknown> {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}.`);
  }
  return (await response.json()) as unknown;
}

/** Try the newest available daily snapshot; every attempted source is validated before it can be published. */
export async function fetchExchangeRatesDocument(options: FetchExchangeRatesOptions = {}): Promise<FetchExchangeRatesResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? new Date();
  const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;
  const failures: string[] = [];

  for (const date of candidateRateDates(now)) {
    for (const sourceUrl of exchangeRateSourceUrls(date)) {
      try {
        const payload = await downloadJson(sourceUrl, fetchImpl, timeoutMs);
        return { document: buildExchangeRatesDocument(payload, date, formatUpdatedAtUtc(now)), sourceUrl, failures };
      } catch (error) {
        failures.push(`${sourceUrl}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  throw new Error(`Unable to fetch exchange rates.\n${failures.join('\n')}`);
}
