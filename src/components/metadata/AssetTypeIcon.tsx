import { Banknote, Bitcoin, Car, ChartNoAxesCombined, Gem, House, Landmark, Laptop, Package, Shapes } from 'lucide-preact';
import type { AssetType, BuiltinAssetType } from '../../models/assetType';

const builtinAssetTypeIcons = {
  cash: Banknote,
  bankAccount: Landmark,
  securities: ChartNoAxesCombined,
  crypto: Bitcoin,
  realEstate: House,
  vehicles: Car,
  preciousMetalsAndJewelry: Gem,
  electronics: Laptop,
  collectibles: Package,
  other: Shapes,
} satisfies Record<BuiltinAssetType, typeof Shapes>;

export function AssetTypeIcon({ type }: { type: AssetType }) {
  const Icon = type in builtinAssetTypeIcons ? builtinAssetTypeIcons[type as BuiltinAssetType] : Shapes;

  return <Icon size={20} aria-hidden="true" />;
}
