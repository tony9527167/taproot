import {
  decodeMetadataResponse,
  decodeOnlineConfig,
  defaultOnlineConfig,
  metadataKinds,
  metadataUrl,
  type MetadataCacheEntry,
  type MetadataKind,
  type OnlineMetadataState,
} from './model';

const storageKey = 'taproot.onlineMetadata.v1';

function decodeCacheEntry(kind: MetadataKind, value: unknown): MetadataCacheEntry | undefined {
  if (!value || typeof value !== 'object' || !('url' in value) || !('fetchedAt' in value) || !('data' in value)) {
    return undefined;
  }
  if (typeof value.fetchedAt !== 'number' || !Number.isSafeInteger(value.fetchedAt) || value.fetchedAt < 0 || value.fetchedAt > Date.now()) {
    return undefined;
  }
  if (!value.data || typeof value.data !== 'object' || Array.isArray(value.data)) {
    return undefined;
  }
  const data = { ...value.data };
  const items: unknown = Reflect.get(data, kind);
  if (['assetTypes', 'unitTypes', 'institutions'].includes(kind) && Array.isArray(items)) {
    Reflect.set(
      data,
      kind,
      items.map((item: unknown) => {
        if (!item || typeof item !== 'object' || !('displayName' in item) || typeof item.displayName !== 'string') {
          return item;
        }
        return {
          ...item,
          displayName: { en: item.displayName },
          ...(!('group' in item) && 'displayGroupRawValue' in item ? { group: item.displayGroupRawValue } : {}),
          ...(!('description' in item) && 'displayDescription' in item ? { description: item.displayDescription } : {}),
          ...(!('unit' in item) && 'defaultUnitType' in item ? { unit: item.defaultUnitType } : {}),
        };
      })
    );
  }
  const envelope = { ...data, ...('updatedAtUtc' in value ? { updatedAtUtc: value.updatedAtUtc } : {}) };
  return { url: metadataUrl(value.url), fetchedAt: value.fetchedAt, ...decodeMetadataResponse(kind, envelope, true) };
}

export function readOnlineMetadata(): OnlineMetadataState {
  const fallback = { config: defaultOnlineConfig(), cache: {} };
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (!value || typeof value !== 'object' || !('config' in value) || !('cache' in value)) {
      return fallback;
    }
    const state: OnlineMetadataState = { config: decodeOnlineConfig(value.config), cache: {} };
    if (!value.cache || typeof value.cache !== 'object') {
      return state;
    }
    for (const kind of metadataKinds) {
      try {
        const entry = decodeCacheEntry(kind, Reflect.get(value.cache, kind));
        if (entry) {
          state.cache[kind] = entry;
        }
      } catch {
        // A damaged category must not discard other caches or the user's settings.
      }
    }
    return state;
  } catch {
    return fallback;
  }
}

export function saveOnlineMetadata(state: OnlineMetadataState): void {
  // Throw on quota/privacy failures so the UI never reports an unsaved update as successful.
  localStorage.setItem(storageKey, JSON.stringify(state));
}
