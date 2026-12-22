import type { AssetCurrency } from './assetCurrency';
import type { AssetType } from './assetType';
import type { AssetUnitType } from './assetUnitType';
import type { UUID } from './customType';
import type { Institution } from './institution';

export interface Asset {
  id: UUID;

  // Logical asset category key (for example: "CASH", "SECURITIES", "CRYPTO").
  type: AssetType;

  // Total value stored as a fixed-point integer.
  // Example: value = 123456, currencyScale = 2 => 1234.56 USD.
  value: bigint;
  currency: AssetCurrency;
  currencyScale: number;

  // Quantity stored as a fixed-point integer.
  // Example: quantity = 52310000, quantityScale = 6 => 52.31.
  quantity: bigint;
  quantityScale: number;

  // Stable unit identifier for quantity measurement.
  // Example: "SHARE", "GRAM", "TOLA", "UNIT".
  unitType: AssetUnitType;

  // Human-readable symbol for the asset (e.g. "QQQ", "AAPL").
  symbol: string;

  // Last valuation timestamp in Unix milliseconds.
  // Required for market assets (for example: securities, crypto).
  valuationAtUnixMs?: number;

  modifiedAtUnixMs?: number;

  note: string;

  institution?: Institution;
  accountName?: string;
}
