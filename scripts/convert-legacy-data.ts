// cspell:ignore squaremeter sqmeter sqfoot ownershippercent troyounce
import { formatAmount } from '../src/finance/fixedPoint';
import { importAssetCsv, parseCsv } from '../src/storage/assetCsv';
import { MAX_BACKUP_BYTES } from '../src/storage/vaultBackup';
import { decodeVaultDocument, isLegacyVersion, type VaultDocument } from '../src/storage/vaultCodec';
import { decryptPayload, deriveVaultKey } from '../src/storage/vaultCrypto';
import { createEncryptedVault, createPlainVault, decodeBase64, validateVaultEnvelope } from '../src/storage/vaultEnvelope';

export { MAX_BACKUP_BYTES };

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Legacy embedded metadata uses `name` and names cryptocurrency precision `minorUnit`. */
function convertLegacyCryptocurrencies(value: unknown): unknown {
  if (!Array.isArray(value)) {
    return value;
  }
  return value.map((entry) => {
    if (!isRecord(entry)) {
      return entry;
    }
    let converted: Record<string, unknown> = entry;
    if ('minorUnit' in converted && !('decimals' in converted)) {
      const { minorUnit, ...rest } = converted;
      converted = { ...rest, decimals: minorUnit };
    }
    if (typeof converted.name === 'string' && !('displayName' in converted)) {
      const { name, ...rest } = converted;
      converted = { ...rest, displayName: { en: name } };
    }
    return converted;
  });
}

function convertLegacyMetadata(value: unknown): unknown {
  if (!isRecord(value)) {
    return value;
  }
  return {
    ...value,
    ...(value.metadata === undefined ? {} : { metadata: convertLegacyMetadata(value.metadata) }),
    ...(Array.isArray(value.cryptocurrencies) ? { cryptocurrencies: convertLegacyCryptocurrencies(value.cryptocurrencies) } : {}),
  };
}

/** Convert identity fields only; asset UUIDs and human text are preserved. */
function convertLegacyIdentifiers(value: unknown, field = ''): unknown {
  if (typeof value === 'string') {
    const identityFields = ['type', 'currency', 'unitType', 'unit', 'code', 'group', 'category', 'institutionId'];
    const prefixed = /^(custom:|_:)/i.test(value);
    if (!identityFields.includes(field) && !(field === 'id' && prefixed)) {
      return value;
    }
    const upper = (text: string) => text.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
    if (!prefixed) {
      return upper(value);
    }
    const suffix = value.replace(/^(custom:|_:)/i, '').toUpperCase();
    const prefix = field === 'type' ? 'A' : field === 'unitType' || field === 'unit' ? 'U' : field === 'id' || field === 'institutionId' ? 'I' : 'C';
    if (/^[A-Z0-9_]{1,15}$/.test(suffix)) {
      return `${prefix}${suffix}`;
    }
    // Keep arbitrary legacy names distinct, including UUIDs and non-ASCII IDs.
    let hash = 2166136261;
    for (const character of value.toLowerCase()) {
      hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
    }
    return `${prefix}${suffix.replace(/[^A-Z0-9]/g, '').slice(0, 7)}${hash.toString(16).padStart(8, '0').toUpperCase()}`;
  }
  if (Array.isArray(value)) {
    return value.map((item) => convertLegacyIdentifiers(item, field));
  }
  if (isRecord(value)) {
    const aliases: Record<string, string> = { displayGroupRawValue: 'group', displayDescription: 'description', defaultUnitType: 'unit' };
    const entries = Object.entries(value)
      .filter(([key]) => !aliases[key] || !(aliases[key] in value))
      .map(([key, item]) => {
        const target = aliases[key] ?? key;
        const identity =
          target === 'id'
            ? field === 'unitTypes'
              ? 'unitType'
              : field === 'assetTypes'
                ? 'type'
                : field === 'institution' || field === 'institutions'
                  ? 'institutionId'
                  : target
            : target;
        return [field === 'exchangeRates' ? String(convertLegacyIdentifiers(key, 'currency')) : target, convertLegacyIdentifiers(item, identity)] as const;
      });
    if (new Set(entries.map(([key]) => key)).size !== entries.length) {
      throw new Error('Duplicate converted exchange rate code.');
    }
    return Object.fromEntries(entries);
  }
  return value;
}

/** Convert previous payload shapes and identifiers into the clean v2 document. */
export function convertLegacyPayload(value: unknown): VaultDocument {
  const payload = asRecord(value, 'vault');
  if (payload.version === 2) {
    return decodeVaultDocument(JSON.stringify(convertLegacyIdentifiers(convertLegacyMetadata(payload))));
  }
  if (!isLegacyVersion(payload.version)) {
    throw new Error('version: expected a legacy vault payload.');
  }

  const catalogs = payload.catalogs === undefined ? {} : asRecord(payload.catalogs, 'catalogs');
  const assetTypes = payload.customAssetTypes === undefined ? [] : payload.customAssetTypes;
  if (!Array.isArray(assetTypes)) {
    throw new Error('customAssetTypes: expected an array.');
  }

  return decodeVaultDocument(
    JSON.stringify(
      convertLegacyIdentifiers({
        version: 2,
        assets: payload.assets,
        snapshots: payload.snapshots === undefined ? [] : payload.snapshots,
        metadata: {
          assetTypes: assetTypes.map((entry: unknown) => {
            const type = asRecord(entry, 'customAssetType');
            return { ...type, defaultUnitType: type.defaultUnitType === undefined ? 'unit' : type.defaultUnitType };
          }),
          institutions: payload.customInstitutions === undefined ? [] : payload.customInstitutions,
          unitTypes: catalogs.unitTypes === undefined ? [] : catalogs.unitTypes,
          fiatCurrencies: catalogs.fiatCurrencies ?? [],
          cryptocurrencies: convertLegacyCryptocurrencies(catalogs.cryptocurrencies === undefined ? [] : catalogs.cryptocurrencies),
          exchangeRates: catalogs.exchangeRates === undefined ? {} : catalogs.exchangeRates,
        },
      })
    )
  );
}

function makePlainEnvelope(document: VaultDocument): string {
  return JSON.stringify(createPlainVault(document.assets, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs));
}

async function makeEncryptedEnvelope(document: VaultDocument, password: string): Promise<string> {
  const { envelope, session } = await createEncryptedVault(
    password,
    document.assets,
    document.customAssetTypes,
    document.snapshots,
    document.customInstitutions,
    document.catalogs
  );
  session.lock();
  return JSON.stringify(envelope);
}

/** Convert one backup value to v2, or return null when it is already current. */
async function convertValue(value: unknown, password: string): Promise<string | null> {
  if (!isRecord(value)) {
    return null;
  }

  if (value.format === 'taproot-metadata') {
    if (value.version !== 1) {
      throw new Error('Unsupported metadata backup version.');
    }
    const envelope = await convertValue(value.envelope, password);
    if (envelope === null) {
      return null;
    }
    return JSON.stringify({ ...value, envelope: JSON.parse(envelope) });
  }

  let payload: unknown;
  let encrypted = false;
  if (value.envelopeVersion !== undefined) {
    if (value.envelopeVersion !== 1 || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0) {
      return null;
    }
    const encryption = asRecord(value.encryption, 'encryption');
    encrypted = encryption.name !== 'none';
    if (encrypted) {
      // Encrypted payloads can only be inspected after the user supplies a password.
      if (!password) {
        return null;
      }
      const envelope = validateVaultEnvelope(value);
      const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
      const additionalData = new TextEncoder().encode(
        JSON.stringify(['taproot-vault', 1, envelope.revision, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
      );
      payload = JSON.parse(
        await decryptPayload({ iv: decodeBase64(envelope.encryption.iv), ciphertext: decodeBase64(envelope.ciphertext).buffer }, key, additionalData)
      );
    } else {
      if (typeof value.payload !== 'string' || 'kdf' in value || 'ciphertext' in value) {
        return null;
      }
      payload = JSON.parse(value.payload);
    }
  } else {
    payload = value;
  }

  if (!isRecord(payload) || (!isLegacyVersion(payload.version) && payload.version !== 2)) {
    return null;
  }

  if (payload.version === 2 && JSON.stringify(convertLegacyIdentifiers(payload)) === JSON.stringify(payload)) {
    return null;
  }
  const document = convertLegacyPayload(payload);
  return encrypted ? makeEncryptedEnvelope(document, password) : makePlainEnvelope(document);
}

export async function convertLegacyJson(value: unknown, password = ''): Promise<unknown> {
  const source = asRecord(value, 'vault');
  const converted = await convertValue(source, password);
  if (converted === null) {
    throw new Error('version: expected a legacy vault payload.');
  }
  return JSON.parse(converted);
}

// Preserve unsupported measurements as distinct custom IDs; never rescale quantity.
const legacyUnits: Record<string, string> = {
  unit: 'UNIT',
  token: 'UNIT',
  share: 'SHARE',
  gram: 'GRAM',
  'gram (g)': 'GRAM',
  squaremeter: 'SQ_METER',
  'sq. meter': 'SQ_METER',
  sqmeter: 'SQ_METER',
  sqfoot: 'SQ_FOOT',
  'sq. foot': 'SQ_FOOT',
  acre: 'ACRE',
  hectare: 'HECTARE',
  ping: 'PING',
  'ping (坪)': 'PING',
  ownershippercent: 'PERCENT',
  '% ownership': 'PERCENT',
  percent: 'PERCENT',
  other: 'OTHER',
  item: 'UITEM',
  contract: 'UCONTRACT',
  kilogram: 'UKILOGRAM',
  'kilogram (kg)': 'UKILOGRAM',
  troyounce: 'UTROYOUNCE',
  'troy ounce (ozt)': 'UTROYOUNCE',
  tael: 'UTAEL',
};

function legacyUnitIdentifier(raw: string): string {
  const value = raw.trim();
  if (!value) {
    throw new Error('Unit identifier is required.');
  }
  return legacyUnits[value.toLowerCase()] ?? String(convertLegacyIdentifiers(value, 'unitType'));
}

function legacyCurrencyIdentifier(raw: string): string {
  const value = raw.trim();
  return String(convertLegacyIdentifiers(value, 'currency')).toUpperCase();
}

const magic = new TextEncoder().encode('TAPROOT1');
const LEGACY_HEADER_BYTES = 14;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const MAX_KEY_ITERATIONS = 1_000_000;
type Document = VaultDocument;
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid legacy vault object.');
  }
  return value as Record<string, unknown>;
}

// Legacy exports store signed 64-bit integers as JSON numbers. Quote tokens before JSON.parse
// so values above Number.MAX_SAFE_INTEGER never pass through floating point.
function parseCoreJson(text: string): unknown {
  let result = '';
  let quoted = false;
  const numberPattern = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      result += char;
      if (char === '\\') {
        result += text[++i] ?? '';
      } else if (char === '"') {
        quoted = false;
      }
    } else if (char === '"') {
      quoted = true;
      result += char;
    } else if (char === '-' || /[0-9]/.test(char)) {
      numberPattern.lastIndex = i;
      const token = numberPattern.exec(text)?.[0];
      if (!token) {
        throw new Error('Invalid JSON number.');
      }
      result += JSON.stringify(token);
      i += token.length - 1;
    } else {
      result += char;
    }
  }
  return JSON.parse(result);
}

function safeInteger(value: unknown): number {
  if ((typeof value !== 'string' && typeof value !== 'number') || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new Error('Invalid legacy vault integer.');
  }
  return Number(value);
}

function decodeCoreVault(text: string): Document {
  const vault = record(parseCoreJson(text));
  if (vault.version !== '1' || !Array.isArray(vault.accounts)) {
    throw new Error('Unsupported legacy vault version.');
  }
  const assets: Record<string, unknown>[] = [];
  for (const raw of vault.accounts) {
    const account = record(raw);
    if (!Array.isArray(account.assets) || typeof account.displayName !== 'string') {
      throw new Error('Invalid legacy account.');
    }
    for (const item of account.assets) {
      const source = record(item);
      if (typeof source.currency !== 'string' || typeof source.unitType !== 'string') {
        throw new Error('Invalid legacy asset identifiers.');
      }
      const asset: Record<string, unknown> = {
        ...source,
        currency: legacyCurrencyIdentifier(source.currency),
        unitType: legacyUnitIdentifier(source.unitType),
        currencyScale: safeInteger(source.currencyScale),
        quantityScale: safeInteger(source.quantityScale),
        accountName: account.displayName,
      };
      if (source.valuationAtUnixMs !== undefined && source.valuationAtUnixMs !== null) {
        asset.valuationAtUnixMs = safeInteger(source.valuationAtUnixMs);
      } else {
        delete asset.valuationAtUnixMs;
      }
      const institution = record(account.institution);
      if (institution.id !== 'default') {
        asset.institution = institution;
      }
      assets.push(asset);
    }
  }
  const snapshots = (Array.isArray(vault.snapshots) ? vault.snapshots : []).map((raw) => {
    const snapshot = record(raw);
    const scale = safeInteger(snapshot.totalValueScale);
    if (scale > 9 || typeof snapshot.totalValue !== 'string' || !/^\d+$/.test(snapshot.totalValue)) {
      throw new Error('Invalid legacy snapshot.');
    }
    return { at: safeInteger(snapshot.capturedAtUnixMs), currency: snapshot.baseCurrency, total: formatAmount(BigInt(snapshot.totalValue), scale) };
  });
  // Optional legacy extensions preserve catalog definitions and multi-currency history.
  let metadata: Record<string, unknown> = {};
  if (vault.taprootWeb !== undefined) {
    metadata = record(vault.taprootWeb);
    // The lossless tokenizer quoted all numbers; restore schema metadata explicitly.
    metadata = JSON.parse(JSON.stringify(metadata), (key, value) => (['version', 'at', 'minorUnit'].includes(key) ? safeInteger(value) : value));
  }
  return decodeVaultDocument(
    JSON.stringify(
      convertLegacyIdentifiers({
        version: 2,
        snapshots: metadata.snapshots ?? snapshots,
        assets,
        metadata: convertLegacyMetadata(metadata.metadata) ?? { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
      })
    )
  );
}

async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>, count: number): Promise<CryptoKey> {
  if (!password) {
    throw new Error('A legacy vault password is required.');
  }
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: count }, key, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

function inspectLegacyVault(data: Uint8Array<ArrayBuffer>) {
  if (
    data.length > MAX_BACKUP_BYTES ||
    data.length < LEGACY_HEADER_BYTES + 1 + NONCE_BYTES + TAG_BYTES ||
    !magic.every((byte, index) => data[index] === byte) ||
    data[8] !== 1
  ) {
    throw new Error('Invalid legacy vault header.');
  }
  const count = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(9);
  const saltLength = data[13];
  if (count < 1 || count > MAX_KEY_ITERATIONS || saltLength < 1 || data.length < LEGACY_HEADER_BYTES + saltLength + NONCE_BYTES + TAG_BYTES) {
    throw new Error('Invalid legacy vault parameters.');
  }
  return {
    count,
    salt: data.slice(LEGACY_HEADER_BYTES, LEGACY_HEADER_BYTES + saltLength),
    iv: data.slice(LEGACY_HEADER_BYTES + saltLength, LEGACY_HEADER_BYTES + saltLength + NONCE_BYTES),
    ciphertext: data.slice(LEGACY_HEADER_BYTES + saltLength + NONCE_BYTES),
  };
}

async function importLegacyVault(data: Uint8Array<ArrayBuffer>, password: string): Promise<Document> {
  const { count, salt, iv, ciphertext } = inspectLegacyVault(data);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, tagLength: 128 }, await keyFor(password, salt, count), ciphertext);
  return decodeCoreVault(new TextDecoder('utf-8', { fatal: true }).decode(plaintext));
}

/** Convert legacy iOS TDF/CSV exports and earlier web JSON backups to v2. */
export async function convertLegacyData(data: Uint8Array<ArrayBuffer>, password = ''): Promise<unknown> {
  if (data.length > MAX_BACKUP_BYTES) {
    throw new Error('Input exceeds 32 MiB.');
  }
  if (magic.every((byte, index) => data[index] === byte)) {
    return JSON.parse(await makeEncryptedEnvelope(await importLegacyVault(data, password), password));
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(data).replace(/^\uFEFF/, '');
  if (/^\s*\{/.test(text)) {
    const value = parseCoreJson(text);
    if (isRecord(value) && value.version === '1' && Array.isArray(value.accounts)) {
      return JSON.parse(makePlainEnvelope(decodeCoreVault(text)));
    }
    return convertLegacyJson(JSON.parse(text), password);
  }
  const rows = parseCsv(text);
  const headers = rows[0] ?? [];
  for (const row of rows.slice(1)) {
    for (const [header, normalize] of [
      ['asset.unitType', legacyUnitIdentifier],
      ['asset.currency', legacyCurrencyIdentifier],
      ['asset.type', (value: string) => String(convertLegacyIdentifiers(value, 'type'))],
      ['institution.id', (value: string) => String(convertLegacyIdentifiers(value, 'id'))],
    ] as const) {
      const index = headers.indexOf(header);
      if (index >= 0 && row[index]) {
        row[index] = normalize(row[index]);
      }
    }
  }
  const csv = rows.map((row) => row.map((value) => '"' + value.replaceAll('"', '""') + '"').join(',')).join('\n');
  return JSON.parse(makePlainEnvelope(importAssetCsv(csv)));
}
