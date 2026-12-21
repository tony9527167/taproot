import type { Asset } from '@/models/asset';
import { builtinAssetTypes, builtinAssetUnits, requiresValuation } from '@/models/assetMetadata';
import { isCustomAssetTypeIdentifier } from '@/models/assetTypeIdentifier';
import { customIdentifierPrefix, isCustomIdentifier } from '@/models/customType';
import { isCustomUnitTypeIdentifier } from '@/models/unitTypeIdentifier';

export interface AssetValidationError {
  field: keyof Asset;
  message: string;
}

export function validateAsset(asset: Asset): AssetValidationError[] {
  const errors: AssetValidationError[] = [];

  if (asset.valuationAtUnixMs === undefined) {
    if (requiresValuation(asset.type)) {
      errors.push({
        field: 'valuationAtUnixMs',
        message: 'Market assets require a valuation time.',
      });
    }
  } else if (!Number.isSafeInteger(asset.valuationAtUnixMs) || asset.valuationAtUnixMs < 0) {
    errors.push({
      field: 'valuationAtUnixMs',
      message: 'Valuation time must be a nonnegative safe integer.',
    });
  }

  if (asset.currency.startsWith(`${customIdentifierPrefix}:`) && !isCustomIdentifier(asset.currency)) {
    errors.push({ field: 'currency', message: 'Invalid custom identifier.' });
  }

  if (!builtinAssetTypes.some((type) => type === asset.type) && !isCustomAssetTypeIdentifier(asset.type)) {
    errors.push({ field: 'type', message: 'Invalid custom identifier.' });
  }

  if (!builtinAssetUnits.some((unit) => unit === asset.unitType) && !isCustomUnitTypeIdentifier(asset.unitType)) {
    errors.push({ field: 'unitType', message: 'Invalid custom identifier.' });
  }

  return errors;
}
