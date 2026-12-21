export const dateFormats = [
  { pattern: 'YYYY-MM-DD', en: 'Default · ISO 8601', zh: '默认 · ISO 8601', zhTW: '預設 · ISO 8601' },
  { pattern: 'DD/MM/YYYY', en: 'Europe · Singapore · Hong Kong', zh: '欧洲 · 新加坡 · 香港', zhTW: '歐洲 · 新加坡 · 香港' },
  { pattern: 'DD.MM.YYYY', en: 'Europe · Germany, Switzerland', zh: '欧洲 · 德国、瑞士', zhTW: '歐洲 · 德國、瑞士' },
  { pattern: 'DD-MM-YYYY', en: 'Europe · Netherlands', zh: '欧洲 · 荷兰', zhTW: '歐洲 · 荷蘭' },
  { pattern: 'MM/DD/YYYY', en: 'United States', zh: '美国', zhTW: '美國' },
  { pattern: 'YYYY年MM月DD日', en: 'Mainland China · Hong Kong · Taiwan', zh: '中国大陆 · 香港 · 台湾', zhTW: '中國大陸 · 香港 · 臺灣' },
  { pattern: 'YYYY/MM/DD', en: 'Taiwan · Mainland China', zh: '台湾 · 中国大陆', zhTW: '臺灣 · 中國大陸' },
] as const;
export type DateFormat = (typeof dateFormats)[number]['pattern'];
export const defaultDateFormat = dateFormats[0].pattern;
const key = 'taproot.dateFormat';

export function readDateFormat(): DateFormat {
  try {
    const saved = localStorage.getItem(key);
    return dateFormats.find((item) => item.pattern === saved)?.pattern ?? defaultDateFormat;
  } catch {
    return defaultDateFormat;
  }
}

export function saveDateFormat(format: DateFormat) {
  try {
    localStorage.setItem(key, format);
  } catch {
    // Keep the in-memory preference when browser storage is disabled.
  }
}

// Calendar dates such as the bundled rate date must never shift with the timezone.
export function formatDate(iso: string, pattern: DateFormat = defaultDateFormat) {
  const [year, month, day] = iso.split('-');
  return pattern.replace('YYYY', year).replace('MM', month).replace('DD', day);
}

export function localDateTime(timestamp: number, pattern?: DateFormat) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) {
    return '';
  }
  const local = new Date(timestamp - date.getTimezoneOffset() * 60000).toISOString();
  return formatDate(local.slice(0, 10), pattern) + ' ' + local.slice(11, 19);
}

export function localDateTimeFromUtc(value: string, pattern?: DateFormat): string {
  const timestamp = Date.parse(`${value.replace(' ', 'T')}Z`);

  return localDateTime(timestamp, pattern);
}
