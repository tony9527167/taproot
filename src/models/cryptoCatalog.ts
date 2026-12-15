// cspell:disable
// Generated from Taproot iOS source copies in scripts/data.
// Regenerate: node scripts/sync-crypto-catalog.mjs
export const cryptoCatalog = {
  BTC: { name: 'Bitcoin', chineseName: '比特币', nativeName: 'Bitcoin', minorUnit: 8, rate: '0.0013178351' },
  USDT: { name: 'Tether', chineseName: '泰达币', nativeName: 'Tether', minorUnit: 6, rate: '100.046466' },
  USDC: { name: 'USD Coin', chineseName: '', nativeName: 'USD Coin', minorUnit: 6, rate: '100.020064' },
  ETH: { name: 'Ethereum', chineseName: '以太坊', nativeName: 'Ethereum', minorUnit: 18, rate: '0.044398286' },
  XRP: { name: 'XRP', chineseName: '瑞波币', nativeName: 'XRP', minorUnit: 6, rate: '72.822893' },
  BNB: { name: 'BNB', chineseName: '币安币', nativeName: 'BNB', minorUnit: 18, rate: '0.16190757' },
  SOL: { name: 'Solana', chineseName: '索拉纳', nativeName: 'Solana', minorUnit: 9, rate: '1.2040021' },
  DOGE: { name: 'Dogecoin', chineseName: '狗狗币', nativeName: 'Dogecoin', minorUnit: 8, rate: '938.079748' },
  ADA: { name: 'Cardano', chineseName: '艾达币', nativeName: 'Cardano', minorUnit: 6, rate: '405.085711' },
  TRX: { name: 'TRON', chineseName: '波场', nativeName: 'TRON', minorUnit: 6, rate: '308.766665' },
  XMR: { name: 'Monero', chineseName: '门罗币', nativeName: 'Monero', minorUnit: 12, rate: '0.26491675' },
  ETC: { name: 'Ethereum Classic', chineseName: '以太经典', nativeName: 'Ethereum Classic', minorUnit: 18, rate: '11.987141' },
  RVN: { name: 'Ravencoin', chineseName: '渡鸦币', nativeName: 'Ravencoin', minorUnit: 8, rate: '17144.394629' },
} as const;
export type BuiltinCryptocurrency = keyof typeof cryptoCatalog;
