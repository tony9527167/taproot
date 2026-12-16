import { iosUnitIdentifier, iosCurrencyIdentifier } from './iosIdentifiers';
import type { Asset } from '../models/asset';
import type { Snapshot } from '../models/snapshot';
import { builtinInstitutions } from '../models/metadata';
import { decodeVaultDocument, encodeVaultPayload } from './vaultCodec';

// Source contract: Taproot iOS Models/AssetCSVCodec.swift.
export const assetCsvHeaders = [
  'account.id',
  'account.displayName',
  'account.firstName',
  'account.lastName',
  'account.type',
  'institution.id',
  'asset.id',
  'asset.type',
  'asset.value',
  'asset.currency',
  'asset.currencyScale',
  'asset.quantity',
  'asset.quantityScale',
  'asset.unitType',
  'asset.symbol',
  'institution.regionCode',
  'institution.displayName',
  'institution.description',
  'institution.category',
  'asset.valuationAtUnixMs',
  'asset.note',
] as const;
const snapshotHeaders = ['snapshot.capturedAtUnixMs', 'snapshot.totalNetWorth', 'snapshot.primaryCurrency'];
const triggerHeader = 'snapshot.trigger';

export class CsvCompatibilityError extends Error {}

export function exportAssetCsv(assets: readonly Asset[], snapshots: readonly Snapshot[] = []): string {
  // Validate the same boundary used for local saves before exporting.
  encodeVaultPayload(assets, [], snapshots);
  // The iOS CSV importer skips zero quantities and invalid valuation timestamps.
  // Reject the export rather than reporting success for a lossy transfer.
  if (assets.some((asset) => asset.quantity === 0n || asset.valuationAtUnixMs === 0)) throw new CsvCompatibilityError('Incompatible iOS CSV asset.');
  const headers: readonly string[] = snapshots.length ? [...assetCsvHeaders, ...snapshotHeaders, triggerHeader] : assetCsvHeaders;
  const rows: string[][] = [Array.from(headers)];
  for (const asset of assets) {
    const institution = asset.institution;
    rows.push([
      asset.id,
      asset.accountName ?? '',
      '',
      '',
      'personal',
      institution?.id ?? 'none',
      asset.id,
      asset.type,
      String(asset.value),
      asset.currency,
      String(asset.currencyScale),
      String(asset.quantity),
      String(asset.quantityScale),
      asset.unitType,
      asset.symbol,
      institution?.regionCode ?? 'ZZ',
      institution?.displayName ?? 'None',
      institution?.description ?? '',
      institution?.category ?? '',
      asset.valuationAtUnixMs === undefined ? '' : String(asset.valuationAtUnixMs),
      asset.note,
      ...(snapshots.length ? ['', '', '', ''] : []),
    ]);
  }
  for (const snapshot of snapshots)
    rows.push([...assetCsvHeaders.map(() => ''), String(snapshot.at), snapshot.total, snapshot.currency, snapshot.trigger ?? '']);
  return rows.map((row) => row.map((value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(',')).join('\r\n');
}

// Quoted fields may contain commas, CR/LF and doubled quotes. Reject malformed
// quoting instead of replacing current data with a partially parsed import.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else value += char;
    } else if (char === ',' || char === '\n' || char === '\r') {
      row.push(value);
      value = '';
      closed = false;
      if (char !== ',') {
        if (char === '\r' && text[i + 1] === '\n') i++;
        rows.push(row);
        row = [];
      }
    } else if (char === '"' && !value && !closed) quoted = true;
    else {
      if (closed || char === '"') throw new Error('Malformed CSV quoting.');
      value += char;
    }
  }
  if (quoted) throw new Error('Unclosed CSV quote.');
  if (value || row.length || closed) rows.push([...row, value]);
  return rows;
}

export function importAssetCsv(text: string) {
  const [rawHeaders, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  if (!rawHeaders) throw new Error('CSV is empty.');
  const headers = rawHeaders.map((header) => header.trim());
  if (new Set(headers).size !== headers.length) throw new Error('Duplicate CSV headers.');
  for (const header of assetCsvHeaders.slice(0, 15)) {
    if (!headers.includes(header)) throw new Error(`Missing CSV header: ${header}`);
  }
  const assets: Record<string, unknown>[] = [];
  const snapshots: Record<string, unknown>[] = [];
  for (const [index, row] of rows.entries()) {
    if (row.every((value) => !value.trim())) continue;
    if (row.length !== headers.length) throw new Error(`CSV row ${index + 2}: wrong field count.`);
    const get = (key: string) => row[headers.indexOf(key)] ?? '';
    const numeric = (key: string) => {
      const value = get(key).trim();
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error(`CSV row ${index + 2}: invalid ${key}.`);
      return Number(value);
    };
    if (snapshotHeaders.some((key) => get(key))) {
      snapshots.push({
        at: numeric(snapshotHeaders[0]),
        total: get(snapshotHeaders[1]),
        currency: get(snapshotHeaders[2]) || 'USD',
        ...(get(triggerHeader) ? { trigger: get(triggerHeader) } : {}),
      });
      if (!get('asset.id')) continue;
    }
    const asset: Record<string, unknown> = {};
    for (const key of ['id', 'type', 'value', 'currency', 'quantity', 'unitType', 'symbol', 'note']) asset[key] = get(`asset.${key}`);
    asset.unitType = iosUnitIdentifier(get('asset.unitType'));
    asset.currency = iosCurrencyIdentifier(get('asset.currency'));
    asset.currencyScale = numeric('asset.currencyScale');
    asset.quantityScale = numeric('asset.quantityScale');
    if (get('asset.valuationAtUnixMs')) asset.valuationAtUnixMs = numeric('asset.valuationAtUnixMs');
    asset.accountName = get('account.displayName') || [get('account.firstName'), get('account.lastName')].filter(Boolean).join(' ') || '';
    const id = get('institution.id');
    if (id && id !== 'none') {
      const canonical = id.split('::');
      const institutionID = canonical.at(-1)!;
      const regionCode =
        get('institution.regionCode') ||
        (canonical.length > 1 ? canonical[0] : builtinInstitutions.find((item) => item.id === institutionID)?.regionCode) ||
        'ZZ';
      const known = builtinInstitutions.find((item) => item.id === institutionID && item.regionCode === regionCode);
      asset.institution = {
        id: institutionID,
        regionCode,
        displayName: get('institution.displayName') || known?.displayName || institutionID,
        ...(get('institution.description') ? { description: get('institution.description') } : {}),
        ...(get('institution.category') ? { category: get('institution.category') } : {}),
      };
    }
    assets.push(asset);
  }
  if (!assets.length && !snapshots.length) throw new Error('CSV has no asset or snapshot rows.');
  return decodeVaultDocument(
    JSON.stringify({
      schemaVersion: 2,
      assets,
      snapshots,
      metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    })
  );
}
