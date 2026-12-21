import { Bitcoin, Building2, ChartNoAxesCombined, CreditCard, Landmark, Wallet } from 'lucide-preact';

import type { InstitutionCategory } from '@/models/institution';

const institutionCategoryIcons = {
  BANK: Landmark,
  BROKERAGE: ChartNoAxesCombined,
  CRYPTO_EXCHANGE: Bitcoin,
  PAYMENT_PROVIDER: CreditCard,
  WALLET: Wallet,
  OTHER: Building2,
} satisfies Record<InstitutionCategory, typeof Landmark>;

export function InstitutionCategoryIcon({ category = 'OTHER' }: { category?: InstitutionCategory }) {
  const Icon = institutionCategoryIcons[category];

  return <Icon size={20} aria-hidden="true" />;
}
