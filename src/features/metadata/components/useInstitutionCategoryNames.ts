import { useLanguage } from '@/i18n/language';
import type { InstitutionCategory } from '@/models/institution';

export function useInstitutionCategoryNames(): Record<InstitutionCategory, string> {
  const { t } = useLanguage();
  return {
    bank: t.institutionBank,
    brokerage: t.institutionBrokerage,
    cryptoExchange: t.institutionCryptoExchange,
    paymentProvider: t.institutionPaymentProvider,
    wallet: t.institutionWallet,
    other: t.other,
  };
}
