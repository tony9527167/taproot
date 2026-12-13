const KEY_LANGUAGE_PREFERENCE = 'taproot.language';

export type Language = 'en' | 'zh-CN';
export type LanguagePreference = 'system' | Language;

export function readLanguagePreference(): LanguagePreference {
  try {
    const saved = localStorage.getItem(KEY_LANGUAGE_PREFERENCE);
    return saved === 'en' || saved === 'zh-CN' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function saveLanguagePreference(language: LanguagePreference) {
  try {
    localStorage.setItem(KEY_LANGUAGE_PREFERENCE, language);
  } catch {
    // Keep the in-memory preference when storage is unavailable.
  }
}

export function resolveLanguage(preference: LanguagePreference): Language {
  if (preference !== 'system') {
    return preference;
  }

  for (const tag of navigator.languages) {
    const locale = new Intl.Locale(tag);

    if (locale.language === 'en') {
      return 'en';
    }

    if (locale.language === 'zh' && locale.maximize().script === 'Hans') {
      return 'zh-CN';
    }
  }

  return 'en'; // Default fallback
}

const en = {
  overview: 'Overview',
  assets: 'Assets',
  byCurrency: 'By currency',
  groupBy: 'Group by',
  allAssets: 'All',
  assetCount: 'Asset count',
  subtotal: 'Subtotal',
  settings: 'Settings',
  languageAndRegion: 'Language and region',
  homeRegion: 'Residential region',
  noRegionsFound: 'No regions found.',
  searchRegions: 'Search regions',
  homeRegionHint: 'Sets the default currency for new assets.',
  backToSettings: 'Back to Settings',
  backToExchangeRates: 'Back to exchange rates',
  exchangeRateDetails: 'Exchange rate',
  addExchangeRate: 'Add rate',
  deleteExchangeRate: 'Delete rate',
  exchangeRateValue: 'Rate',
  exchangeRateBase: 'Base 100 USD',
  exchangeRateBaseHint: 'Each rate shows how much of that currency equals USD 100.',
  bundledRatesSummary: 'Built-in exchange rates are updated with app releases. Last updated on {date}.',
  fiatRates: 'Fiat',
  noExchangeRatesFound: 'No matching exchange rates.',
  bundledRateReadOnly: 'Built-in rates are read-only. Add a custom rate to override one.',
  deleteExchangeRateConfirmation: 'Delete the custom rate for {code}? Its built-in rate will be restored.',
  clearSearch: 'Clear search',
  replaceExchangeRateHint: 'Saving will replace the existing custom rate for this currency.',
  exchangeRateStorageHint: 'Custom rates are saved on this device, separately from asset backups.',
  metadata: 'Metadata',
  exchangeRates: 'Exchange rates',
  customRates: 'custom rates',
  customRate: 'Custom',
  editExchangeRate: 'Edit rate',
  invalidExchangeRate: 'Enter a positive decimal rate (up to 100 characters).',
  exchangeRateSaveFailed: 'Unable to save rate. Your draft is preserved; try again.',
  saveExchangeRate: 'Save rate',
  searchCurrencies: 'Search currencies',
  customRatesApplied: 'Custom rates applied.',
  data: 'Data',
  exportData: 'Export',
  importData: 'Import',
  optionalPassword: 'Password (optional)',
  exportPasswordHint: 'Leave blank for an unencrypted backup, or set a password to encrypt it.',
  importPasswordHint: 'Enter the password for this backup.',
  backupPassword: 'Backup password',
  backupFile: 'Backup file',
  restoreBackup: 'Replace assets',
  restoreConfirmation: 'This will replace all current assets. Assets in backup:',
  backupRestored: 'Backup restored.',
  backupFailed: 'Unable to process backup. Check the file and password, then try again.',
  theme: 'Theme',
  language: 'Language',
  system: 'System',
  auto: 'Auto',
  loading: 'Loading …',
  vaultLoadFailed: 'Failed to load vault',
  vaultLocked: 'This vault is encrypted. Password unlock is not available yet.',

  light: 'Light',
  dark: 'Dark',
  mainNavigation: 'Main navigation',
  addAsset: 'Add asset',
  editAsset: 'Edit asset',
  assetDetails: 'Asset details',
  duplicateAsset: 'Duplicate asset',
  deleteAsset: 'Delete asset',
  deleteAssetConfirmation: 'Are you sure to delete it?',
  deletingAsset: 'Deleting…',
  assetDeleted: 'Asset deleted.',
  assetDeleteFailed: 'Failed to delete asset',
  cash: 'Cash',
  currency: 'Currency',
  noCurrenciesFound: 'No currencies found.',
  assetValue: 'Total value',
  assetNote: 'Note (optional)',
  invalidAmount: 'Enter a nonnegative amount with at most {scale} decimal places, within the supported range.',
  saveAsset: 'Save asset',
  savingAsset: 'Saving…',
  assetSaved: 'Asset saved.',
  assetSaveFailed: 'Failed to save asset',
  closeDialog: 'Close dialog',
  cancel: 'Cancel',
  confirm: 'Confirm',
  noAssets: 'No assets yet.',
  totalUnavailable: 'Total unavailable: an exchange rate is missing.',
  totalNetWorth: 'Total net worth',
  exchangeRateSnapshot: 'Bundled exchange rates dated',
  allRightsReserved: 'All rights reserved.',
  version: 'Version',
};

type Messages = Record<keyof typeof en, string>;

const zhCN: Messages = {
  overview: '概览',
  assets: '资产',
  byCurrency: '按币种汇总',
  groupBy: '分组方式',
  allAssets: '全部',
  assetCount: '资产数量',
  subtotal: '小计',
  settings: '设置',
  languageAndRegion: '语言与地区',
  homeRegion: '居住地区',
  noRegionsFound: '未找到地区。',
  searchRegions: '搜索地区',
  homeRegionHint: '设置新资产的默认币种。',
  backToSettings: '返回设置',
  backToExchangeRates: '返回汇率列表',
  exchangeRateDetails: '汇率详情',
  addExchangeRate: '新增汇率',
  deleteExchangeRate: '删除汇率',
  exchangeRateValue: '汇率',
  exchangeRateBase: '基准 100 USD',
  exchangeRateBaseHint: '每条汇率表示对应货币与 USD 100 的换算结果。',
  bundledRatesSummary: '内置汇率随应用版本更新。最近更新于 {date}。',
  fiatRates: '法币',
  noExchangeRatesFound: '没有匹配的汇率。',
  bundledRateReadOnly: '内置汇率为只读，可新增自定义汇率覆盖。',
  deleteExchangeRateConfirmation: '删除 {code} 的自定义汇率？删除后将恢复内置汇率。',
  clearSearch: '清除搜索',
  replaceExchangeRateHint: '保存后将替换该币种已有的自定义汇率。',
  exchangeRateStorageHint: '自定义汇率保存在此设备，与资产备份分开存储。',
  metadata: '元数据',
  exchangeRates: '汇率',
  customRates: '条自定义汇率',
  customRate: '自定义',
  editExchangeRate: '编辑汇率',
  invalidExchangeRate: '请输入正十进制汇率（最多 100 个字符）。',
  exchangeRateSaveFailed: '无法保存汇率，草稿已保留，请重试。',
  saveExchangeRate: '保存汇率',
  searchCurrencies: '搜索币种',
  customRatesApplied: '已应用自定义汇率。',
  data: '数据',
  exportData: '导出',
  importData: '导入',
  optionalPassword: '密码（选填）',
  exportPasswordHint: '留空导出未加密备份，或设置密码加密备份。',
  importPasswordHint: '请输入此备份的密码。',
  backupPassword: '备份密码',
  backupFile: '备份文件',
  restoreBackup: '替换资产',
  restoreConfirmation: '此操作将替换全部现有资产。备份中的资产数量：',
  backupRestored: '备份已恢复。',
  backupFailed: '无法处理备份，请检查文件和密码后重试。',
  theme: '主题',
  language: '语言',
  system: '跟随系统',
  auto: '自动',
  loading: '正在加载…',
  vaultLoadFailed: '无法加载资产库',
  vaultLocked: '此资产库已加密，密码解锁功能尚未接入。',

  light: '浅色',
  dark: '深色',
  mainNavigation: '主导航',
  addAsset: '添加资产',
  editAsset: '编辑资产',
  assetDetails: '资产详情',
  duplicateAsset: '复制资产',
  deleteAsset: '删除资产',
  deleteAssetConfirmation: '确定要删除吗？',
  deletingAsset: '正在删除…',
  assetDeleted: '资产已删除。',
  assetDeleteFailed: '无法删除资产',
  cash: '现金',
  currency: '币种',
  noCurrenciesFound: '未找到币种。',
  assetValue: '总价值',
  assetNote: '备注（选填）',
  invalidAmount: '请输入支持范围内的非负金额，最多保留 {scale} 位小数。',
  saveAsset: '保存资产',
  savingAsset: '正在保存…',
  assetSaved: '资产已保存。',
  assetSaveFailed: '无法保存资产',
  closeDialog: '关闭弹窗',
  cancel: '取消',
  confirm: '确认',
  noAssets: '暂无资产。',
  totalUnavailable: '暂时无法计算总额：缺少汇率。',
  totalNetWorth: '总净资产',
  exchangeRateSnapshot: '内置汇率日期',
  allRightsReserved: '保留所有权利。',
  version: '版本',
};

export const messages: Record<Language, Messages> = {
  en,
  'zh-CN': zhCN,
};
