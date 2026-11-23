export type InstitutionCategory = 'bank' | 'brokerage' | 'cryptoExchange' | 'paymentProvider' | 'wallet' | 'other';

export interface Institution {
  id: string;
  regionCode: string;
  displayName: string;
  description?: string;
  category?: InstitutionCategory;
}
