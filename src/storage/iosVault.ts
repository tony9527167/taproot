import type { Asset } from '../models/asset';
import { formatAmount } from '../finance/fixedPoint';
import { decodeVaultDocument, encodeVaultPayload } from './vaultCodec';
import { iosCurrencyIdentifier, iosUnitIdentifier } from './iosIdentifiers';

const magic = new TextEncoder().encode('TAPROOT1');
const maxFileBytes = 32 * 1024 * 1024;
const iterations = 600_000;

type Document = ReturnType<typeof decodeVaultDocument>;

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid iOS vault object.');
  return value as Record<string, unknown>;
}

// JSONDecoder encodes Int64 as JSON numbers. Quote numeric tokens before JSON.parse
// so values above Number.MAX_SAFE_INTEGER never pass through floating point.
export function parseCoreJson(text: string): unknown {
  let result = '';
  let quoted = false;
  const numberPattern = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      result += char;
      if (char === '\\') result += text[++i] ?? '';
      else if (char === '"') quoted = false;
    } else if (char === '"') {
      quoted = true;
      result += char;
    } else if (char === '-' || /[0-9]/.test(char)) {
      numberPattern.lastIndex = i;
      const token = numberPattern.exec(text)?.[0];
      if (!token) throw new Error('Invalid JSON number.');
      result += JSON.stringify(token);
      i += token.length - 1;
    } else result += char;
  }
  return JSON.parse(result);
}

function stringifyCore(value: unknown): string {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return `[${value.map(stringifyCore).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => `${JSON.stringify(key)}:${stringifyCore(item)}`)
      .join(',')}}`;
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error('Unsupported iOS vault value.');
  return encoded;
}

function safeInteger(value: unknown): number {
  if ((typeof value !== 'string' && typeof value !== 'number') || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)))
    throw new Error('Invalid iOS vault integer.');
  return Number(value);
}

export function decodeCoreVault(text: string): Document {
  const vault = record(parseCoreJson(text));
  if (vault.version !== '1' || !Array.isArray(vault.accounts)) throw new Error('Unsupported iOS vault version.');
  const assets: Record<string, unknown>[] = [];
  for (const raw of vault.accounts) {
    const account = record(raw);
    if (!Array.isArray(account.assets) || typeof account.displayName !== 'string') throw new Error('Invalid iOS account.');
    for (const item of account.assets) {
      const source = record(item);
      if (typeof source.currency !== 'string' || typeof source.unitType !== 'string') throw new Error('Invalid iOS asset identifiers.');
      const asset: Record<string, unknown> = {
        ...source,
        currency: iosCurrencyIdentifier(source.currency),
        unitType: iosUnitIdentifier(source.unitType),
        currencyScale: safeInteger(source.currencyScale),
        quantityScale: safeInteger(source.quantityScale),
        accountName: account.displayName,
      };
      if (source.valuationAtUnixMs !== undefined && source.valuationAtUnixMs !== null) asset.valuationAtUnixMs = safeInteger(source.valuationAtUnixMs);
      else delete asset.valuationAtUnixMs;
      const institution = record(account.institution);
      if (institution.id !== 'default') asset.institution = institution;
      assets.push(asset);
    }
  }
  const snapshots = (Array.isArray(vault.snapshots) ? vault.snapshots : []).map((raw) => {
    const snapshot = record(raw);
    const scale = safeInteger(snapshot.totalValueScale);
    if (scale > 9 || typeof snapshot.totalValue !== 'string' || !/^\d+$/.test(snapshot.totalValue)) throw new Error('Invalid iOS snapshot.');
    return { at: safeInteger(snapshot.capturedAtUnixMs), currency: snapshot.baseCurrency, total: formatAmount(BigInt(snapshot.totalValue), scale) };
  });
  // Swift Codable ignores this optional extension. It preserves web-only catalog
  // definitions and multi-currency history in web-to-web .tdf round trips.
  let metadata: Record<string, unknown> = {};
  if (vault.taprootWeb !== undefined) {
    metadata = record(vault.taprootWeb);
    // The lossless tokenizer quoted all numbers; restore schema metadata explicitly.
    metadata = JSON.parse(JSON.stringify(metadata), (key, value) => (['schemaVersion', 'at', 'minorUnit'].includes(key) ? safeInteger(value) : value));
  }
  return decodeVaultDocument(
    JSON.stringify({
      schemaVersion: 2,
      snapshots: metadata.snapshots ?? snapshots,
      assets,
      metadata: metadata.metadata ?? { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    })
  );
}

export function encodeCoreVault(document: Document, baseCurrency = 'USD'): string {
  const validated = decodeVaultDocument(
    encodeVaultPayload(document.assets, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs)
  );
  const { assets } = validated;
  const metadata = {
    snapshots: validated.snapshots,
    metadata: {
      assetTypes: validated.customAssetTypes,
      institutions: validated.customInstitutions,
      ...validated.catalogs,
    },
  };
  const supported: Record<string, readonly string[]> = {
    cash: ['unit'],
    bankAccount: ['unit'],
    securities: ['share', 'percent', 'unit'],
    crypto: ['unit'],
    realEstate: ['unit', 'percent', 'ping', 'sqFoot', 'sqMeter', 'acre', 'hectare'],
    commodities: ['unit', 'gram'],
    collectibles: ['unit'],
  };
  for (const asset of assets) {
    const customAllowed = ['realEstate', 'commodities', 'collectibles', 'other'].includes(asset.type) || asset.type.startsWith('custom:');
    if (supported[asset.type] && !supported[asset.type].includes(asset.unitType) && !(customAllowed && asset.unitType.startsWith('custom:')))
      throw new Error('Asset unit is incompatible with the iOS core.');
    if (asset.valuationAtUnixMs === 0) throw new Error('iOS requires a positive valuation timestamp.');
  }
  const accounts = assets.map(({ institution, accountName, ...asset }: Asset) => ({
    id: asset.id,
    firstName: '',
    middleName: '',
    lastName: '',
    displayName: accountName ?? '',
    type: 'personal',
    institution: institution ?? { id: 'default', regionCode: 'ZZ', displayName: 'Default Institution' },
    assets: [asset],
  }));
  return stringifyCore({
    version: 1,
    createdAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    baseCurrency,
    accounts,
    snapshots: [],
    cashFlows: [],
    taprootWeb: metadata,
  });
}

async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>, count: number): Promise<CryptoKey> {
  if (!password) throw new Error('An iOS vault password is required.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: count }, key, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export function inspectIosVault(data: Uint8Array<ArrayBuffer>) {
  if (data.length > maxFileBytes || data.length < 14 + 1 + 12 + 16 || !magic.every((byte, index) => data[index] === byte) || data[8] !== 1)
    throw new Error('Invalid iOS vault header.');
  const count = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(9);
  const saltLength = data[13];
  if (count < 1 || count > 1_000_000 || saltLength < 1 || data.length < 14 + saltLength + 12 + 16) throw new Error('Invalid iOS vault parameters.');
  return { count, salt: data.slice(14, 14 + saltLength), iv: data.slice(14 + saltLength, 26 + saltLength), ciphertext: data.slice(26 + saltLength) };
}

export async function importIosVault(data: Uint8Array<ArrayBuffer>, password: string): Promise<Document> {
  const { count, salt, iv, ciphertext } = inspectIosVault(data);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, tagLength: 128 }, await keyFor(password, salt, count), ciphertext);
  return decodeCoreVault(new TextDecoder('utf-8', { fatal: true }).decode(plaintext));
}

export async function exportIosVault(document: Document, password: string, baseCurrency = 'USD'): Promise<Uint8Array<ArrayBuffer>> {
  const plaintext = new TextEncoder().encode(encodeCoreVault(document, baseCurrency));
  if (plaintext.length + 58 > maxFileBytes) throw new Error('iOS vault is too large.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  // Swift AES.GCM combined representation is nonce + ciphertext + tag, with no AAD.
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, tagLength: 128 }, await keyFor(password, salt, iterations), plaintext));
  const data = new Uint8Array(14 + salt.length + iv.length + ciphertext.length);
  data.set(magic);
  data[8] = 1;
  new DataView(data.buffer).setUint32(9, iterations);
  data[13] = salt.length;
  data.set(salt, 14);
  data.set(iv, 14 + salt.length);
  data.set(ciphertext, 14 + salt.length + iv.length);
  return data;
}
