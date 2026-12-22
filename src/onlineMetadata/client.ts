import { decodeMetadataResponse, metadataKinds, sourceUrl, type MetadataCache, type MetadataKind, type OnlineMetadataConfig } from './model';

const maxResponseBytes = 2 * 1024 * 1024;
export const metadataRequestTimeoutMs = 20000;

async function fetchMetadata(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error' });
  if (!response.ok || Number(response.headers.get('content-length')) > maxResponseBytes) {
    throw new Error('Metadata download failed.');
  }
  const text = await response.text();
  if (new TextEncoder().encode(text).length > maxResponseBytes) {
    throw new Error('Metadata response too large.');
  }
  return JSON.parse(text) as unknown;
}

export async function updateMetadata(
  config: OnlineMetadataConfig,
  signal: AbortSignal,
  only?: MetadataKind
): Promise<{ cache: MetadataCache; failed: MetadataKind[] }> {
  const requests = new Map<string, Promise<unknown>>();
  const kinds = metadataKinds.filter((kind) => config.enabled && (!only || kind === only) && config.sources[kind].enabled && sourceUrl(config, kind));
  const results = await Promise.allSettled(
    kinds.map(async (kind) => {
      const url = sourceUrl(config, kind);
      let request = requests.get(url);
      if (!request) {
        request = fetchMetadata(url, signal);
        requests.set(url, request);
      }
      const value = await request;
      const decoded = decodeMetadataResponse(kind, value, !config.sources[kind].url);
      return { kind, entry: { ...decoded, url, fetchedAt: Date.now() } };
    })
  );
  const cache: MetadataCache = {};
  const failed: MetadataKind[] = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      cache[result.value.kind] = result.value.entry;
    } else {
      failed.push(kinds[index]);
    }
  });
  return { cache, failed };
}
