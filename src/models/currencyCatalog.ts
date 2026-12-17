// cspell:disable
// Generated from scripts/data/currency-catalog.json: decimal precision and searchable names.
// Regenerate: node scripts/sync-currency-catalog.mjs
import type { BuiltinAssetCurrency } from './assetCurrency';

export const currencyCatalog = {
  USD: {
    scale: 2,
    names: ['United States dollar', '美元', 'United States dollar'],
  },
  EUR: {
    scale: 2,
    names: ['Euro', '欧元', 'Euro'],
  },
  JPY: {
    scale: 0,
    names: ['Japanese yen'],
  },
  GBP: {
    scale: 2,
    names: ['Pound sterling', '英镑', 'Pound sterling'],
  },
  CNY: {
    scale: 2,
    names: ['Renminbi', '人民币', '人民币'],
  },
  HKD: {
    scale: 2,
    names: ['Hong Kong dollar', '港元', '港幣'],
  },
  AUD: {
    scale: 2,
    names: ['Australian dollar'],
  },
  CAD: {
    scale: 2,
    names: ['Canadian dollar'],
  },
  CHF: {
    scale: 2,
    names: ['Swiss franc'],
  },
  SGD: {
    scale: 2,
    names: ['Singapore dollar'],
  },
  NZD: {
    scale: 2,
    names: ['New Zealand dollar'],
  },
  KRW: {
    scale: 0,
    names: ['South Korean won'],
  },
  THB: {
    scale: 2,
    names: ['Thai baht'],
  },
  PHP: {
    scale: 2,
    names: ['Philippine peso'],
  },
  INR: {
    scale: 2,
    names: ['Indian rupee'],
  },
  IDR: {
    scale: 2,
    names: ['Indonesian rupiah'],
  },
  SAR: {
    scale: 2,
    names: ['Saudi riyal'],
  },
  AED: {
    scale: 2,
    names: ['United Arab Emirates dirham'],
  },
  KWD: {
    scale: 3,
    names: ['Kuwaiti dinar'],
  },
  SEK: {
    scale: 2,
    names: ['Swedish krona'],
  },
  NOK: {
    scale: 2,
    names: ['Norwegian krone'],
  },
  DKK: {
    scale: 2,
    names: ['Danish krone'],
  },
  PLN: {
    scale: 2,
    names: ['Polish złoty'],
  },
  HUF: {
    scale: 2,
    names: ['Hungarian forint'],
  },
  CZK: {
    scale: 2,
    names: ['Czech koruna'],
  },
  ILS: {
    scale: 2,
    names: ['Israeli new shekel'],
  },
  TRY: {
    scale: 2,
    names: ['Turkish lira'],
  },
  ZAR: {
    scale: 2,
    names: ['South African rand'],
  },
  BRL: {
    scale: 2,
    names: ['Brazilian real'],
  },
  MXN: {
    scale: 2,
    names: ['Mexican peso'],
  },
  RUB: {
    scale: 2,
    names: ['Russian ruble'],
  },
  MOP: {
    scale: 2,
    names: ['Macanese pataca', '澳门元', '澳門元'],
  },
  TWD: {
    scale: 2,
    names: ['New Taiwan dollar', '新台币', '新臺幣'],
  },
  CNH: {
    scale: 2,
    names: ['Renminbi (offshore)', '离岸人民币', '離岸人民幣'],
  },
} as const satisfies Record<BuiltinAssetCurrency, { scale: number; names: readonly string[] }>;
