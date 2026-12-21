import { useLanguage } from '@/i18n/language';
import type { InstitutionCategory } from '@/models/institution';

export function useInstitutionCategoryNames(): Record<InstitutionCategory, string> {
  const { t } = useLanguage();
  return {
    BANK: t.institutionBank,
    BROKERAGE: t.institutionBrokerage,
    CRYPTO_EXCHANGE: t.institutionCryptoExchange,
    PAYMENT_PROVIDER: t.institutionPaymentProvider,
    WALLET: t.institutionWallet,
    OTHER: t.other,
  };
}
