import { Bitcoin, Building2, ChartNoAxesCombined, CreditCard, Landmark, Wallet } from 'lucide-preact';
import type { InstitutionCategory } from '../../../models/institution';

const institutionCategoryIcons = {
  bank: Landmark,
  brokerage: ChartNoAxesCombined,
  cryptoExchange: Bitcoin,
  paymentProvider: CreditCard,
  wallet: Wallet,
  other: Building2,
} satisfies Record<InstitutionCategory, typeof Landmark>;

export function InstitutionCategoryIcon({ category = 'other' }: { category?: InstitutionCategory }) {
  const Icon = institutionCategoryIcons[category];

  return <Icon size={20} aria-hidden="true" />;
}
