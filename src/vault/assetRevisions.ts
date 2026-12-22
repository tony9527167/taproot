import type { Asset } from '@/models/asset';

function assetContent(asset: Asset): string {
  return JSON.stringify(asset, (key, value: unknown) => {
    if (key === 'modifiedAtUnixMs') {
      return undefined;
    }
    if (typeof value === 'bigint') {
      return value.toString();
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)));
    }
    return value;
  });
}

export function updateAssetRevisions(assets: readonly Asset[], previousAssets: readonly Asset[], at: number): Asset[] {
  const previousById = new Map(previousAssets.map((asset) => [asset.id, asset]));

  return assets.map((asset) => {
    const previous = previousById.get(asset.id);
    if (previous && assetContent(previous) === assetContent(asset)) {
      return { ...asset, modifiedAtUnixMs: asset.modifiedAtUnixMs ?? previous.modifiedAtUnixMs };
    }

    return { ...asset, modifiedAtUnixMs: Math.max(at, (previous?.modifiedAtUnixMs ?? 0) + 1) };
  });
}
