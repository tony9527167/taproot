import type { decodeVaultDocument } from './vaultCodec';
import { encodeVaultPayload } from './vaultCodec';

type Document = ReturnType<typeof decodeVaultDocument>;

// Preserve order and stable identity. Incoming records update matching IDs;
// unrelated records remain. Source: Taproot iOS AssetStore.importStoredAssets.
function mergeBy<T>(current: readonly T[], incoming: readonly T[], identity: (item: T) => string): T[] {
  const records = new Map(current.map((item) => [identity(item), item]));
  for (const item of incoming) records.set(identity(item), item);
  return [...records.values()];
}

export function mergeVaultDocuments(current: Document, incoming: Document): Document {
  const customAssetTypes = mergeBy(current.customAssetTypes, incoming.customAssetTypes, (item) => item.id.toLowerCase());
  const customInstitutions = mergeBy(current.customInstitutions ?? [], incoming.customInstitutions ?? [], (item) => item.id.toLowerCase());
  const unitTypes = mergeBy(current.catalogs?.unitTypes ?? [], incoming.catalogs?.unitTypes ?? [], (item) => item.id.toLowerCase());
  const cryptocurrencies = mergeBy(current.catalogs?.cryptocurrencies ?? [], incoming.catalogs?.cryptocurrencies ?? [], (item) => item.code);
  const assets = mergeBy(current.assets, incoming.assets, (item) => item.id.toLowerCase()).map((asset) => {
    const institution = asset.institution && customInstitutions.find((item) => item.id.toLowerCase() === asset.institution!.id.toLowerCase());
    return {
      ...asset,
      ...(institution ? { institution } : {}),
      type: customAssetTypes.find((item) => item.id.toLowerCase() === asset.type.toLowerCase())?.id ?? asset.type,
      unitType: unitTypes.find((item) => item.id.toLowerCase() === asset.unitType.toLowerCase())?.id ?? asset.unitType,
    };
  });
  const snapshots = mergeBy(current.snapshots, incoming.snapshots, (item) => `${item.currency}:${item.at}`).sort((a, b) => a.at - b.at);
  const catalogs = {
    unitTypes,
    cryptocurrencies,
    ...(current.catalogs?.exchangeRates || incoming.catalogs?.exchangeRates
      ? { exchangeRates: { ...current.catalogs?.exchangeRates, ...incoming.catalogs?.exchangeRates } }
      : {}),
  };
  // Apply the same validation as persistence before returning a preview candidate.
  encodeVaultPayload(assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  return { assets, customAssetTypes, snapshots, customInstitutions, catalogs };
}
