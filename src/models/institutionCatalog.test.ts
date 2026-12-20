// cspell:ignore uSMART Futu Webull moomoo Saxo Robinhood USMARTHKHK WEBULLHKHK IFASTSGSG JPMORGUSNY
// cspell:ignore Huatai CICC CSCLCNBJXXX HUSECNBNXXX CICPCNBBXXX FUTUHKH SSPISGSGXXX
// cspell:ignore ALIPAYCNHZ TENPAYCNSZ ICBKCNBJXXX ICBC
import { expect, it } from 'vitest';
import { institutionCatalog, institutionDisplayName, localizedInstitutionCatalog } from './institutionCatalog';
import { institutionKey } from './institution';

// Catalog selection: https://www.coingecko.com/en/exchanges
// Entity locations: official terms, regulatory registers, and exchange disclosures.
// cspell:disable
it.each([
  ['Coinbase Exchange', 'US'],
  ['OKX', 'SC'],
  ['Kraken', 'US'],
  ['Binance', 'AE'],
  ['Gate', 'MT'],
  ['Bitget', 'SC'],
  ['Bybit', 'AE'],
  ['Bitstamp by Robinhood', 'LU'],
  ['Bitvavo', 'NL'],
  ['Crypto.com Exchange', 'KY'],
])('includes the requested crypto exchange %s in %s', (displayName, regionCode) => {
  const matches = institutionCatalog.filter((institution) => institution.displayName === displayName);

  expect(matches).toHaveLength(1);
  expect(matches[0].regionCode).toBe(regionCode);
  expect(matches[0].category).toBe('cryptoExchange');
  expect(matches[0].id).toMatch(/^_[A-Z0-9]{1,6}[A-Z]{4}$/);
});
// cspell:enable

it.each([
  ['HK', ['uSMART', 'Futu Securities', 'Webull Securities', 'Tiger Brokers Hong Kong']],
  ['SG', ['Moomoo Singapore', 'FSM Global', 'Saxo Markets Singapore']],
  ['US', ['Fidelity Investments', 'Charles Schwab', 'Vanguard', 'Morgan Stanley', 'J.P. Morgan', 'Robinhood']],
])('includes the requested brokerages in %s', (regionCode, names) => {
  for (const displayName of names) {
    const matches = institutionCatalog.filter((institution) => institution.regionCode === regionCode && institution.displayName === displayName);

    expect(matches).toHaveLength(1);
    expect(matches[0].category).toBe('brokerage');
  }
});

it('keeps regional catalog identities unique', () => {
  const identities = institutionCatalog.map(institutionKey);

  expect(new Set(identities).size).toBe(identities.length);
});

it('uses traditional Chinese for Hong Kong institution names', () => {
  const institutions = localizedInstitutionCatalog('zh-TW').filter((institution) => institution.regionCode === 'HK');

  for (const institution of institutions) {
    expect(institution.displayName).toMatch(/\p{Script=Han}/u);
    expect(institution.displayName).not.toMatch(/[汇丰银东亚际证长桥吴虚拟蚂蚁业国务]/u);
  }
});

it.each([
  ['HK', 'HSBC', '滙豐銀行', 'zh-TW', 'Hongkong and Shanghai Banking Corporation'],
  ['HK', 'uSMART', '盈立證券', 'zh-TW', undefined],
  ['HK', 'Webull Securities', '微牛證券', 'zh-TW', undefined],
  ['HK', 'Mox Bank', 'Mox 虛擬銀行', 'zh-TW', undefined],
  ['CN', 'BOC', '中国银行', 'zh-CN', 'Bank of China'],
  ['CN', 'WeChat Pay', '微信支付', 'zh-CN', '财付通支付科技有限公司'],
  ['SG', 'UOB', '大华银行', 'zh-CN', 'United Overseas Bank'],
  ['US', 'Citibank', '花旗银行', 'zh-CN', 'Citibank, N.A.'],
  ['GB', 'Wise', 'Wise', 'zh-CN', 'Wise Payments Limited'],
])('separates the native name from the description for %s %s', (regionCode, displayName, nativeName, language, description) => {
  const institution = institutionCatalog.find((item) => item.regionCode === regionCode && item.displayName === displayName);
  const localized = localizedInstitutionCatalog(language).find((item) => item.regionCode === regionCode && item.id === institution?.id);

  expect(institution).toBeDefined();
  expect(institution?.description).toBe(description);
  expect(localized?.displayName).toBe(nativeName);
});

it('loads complete local institution records without comment rows', () => {
  expect(institutionCatalog.length).toBeGreaterThan(0);

  for (const institution of institutionCatalog) {
    expect(institution.id).not.toMatch(/^__COMMENT_/);
    expect(institution.regionCode).toMatch(/^[A-Z]{2}$/);
    expect(institution.displayName.trim()).not.toBe('');
    expect(institution.category).toBeDefined();
  }
});

it('uses official BIC shapes or explicit internal prefixes throughout the catalog', () => {
  const isoCountryCodes = new Set(['CN', 'HK', 'US', 'SG', 'GB', 'DK', 'FR', 'DE', 'NL', 'ES', 'CH', 'JP', 'CA', 'SC', 'AE', 'MT', 'LU', 'KY']);

  for (const institution of institutionCatalog) {
    const internal = institution.id.startsWith('_');
    const countryCode = internal ? institution.id.slice(-4, -2) : institution.id.slice(4, 6);

    expect(institution.id, institution.displayName).toMatch(internal ? /^_[A-Z0-9]{1,6}[A-Z]{4}$/ : /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{5}$/);
    expect(isoCountryCodes.has(countryCode), institution.displayName).toBe(true);
    expect(isoCountryCodes.has(institution.regionCode), institution.displayName).toBe(true);
  }
});

it.each([
  ['CN', 'CITIC Securities', 'CSCLCNBJXXX'],
  ['CN', 'Huatai Securities', 'HUSECNBNXXX'],
  ['CN', 'CICC', 'CICPCNBBXXX'],
  ['HK', 'Futu Securities', 'FUTUHKH2XXX'],
  ['SG', 'MariBank', 'SSPISGSGXXX'],
])('uses the verified BIC for %s %s', (regionCode, displayName, id) => {
  const institution = institutionCatalog.find((item) => item.regionCode === regionCode && item.displayName === displayName);

  expect(institution?.id).toBe(id);
});

it.each([
  ['HK', 'uSMART', '_USMARTHKHK'],
  ['HK', 'Webull Securities', '_WEBULLHKHK'],
  ['SG', 'FSM Global', '_IFASTSGSG'],
  ['US', 'J.P. Morgan', '_JPMORGUSNY'],
])('uses the assigned internal brokerage ID for %s %s', (regionCode, displayName, id) => {
  const institution = institutionCatalog.find((item) => item.regionCode === regionCode && item.displayName === displayName);

  expect(institution?.id).toBe(id);
  expect(institution?.id).toMatch(/^_[A-Z0-9]{1,6}[A-Z]{4}$/);
});

it.each([
  ['Alipay', '_ALIPAYCNHZ'],
  ['WeChat Pay', '_TENPAYCNSZ'],
])('uses a prefixed internal ID without a branch suffix for %s', (displayName, id) => {
  const institution = institutionCatalog.find((item) => item.regionCode === 'CN' && item.displayName === displayName);

  expect(institution?.id).toBe(id);
  expect(institution?.id).toMatch(/^_[A-Z0-9]{1,6}[A-Z]{4}$/);
});

// FSB November 2026 list: https://www.fsb.org/uploads/P251126.pdf.
// cspell:disable
it.each([
  ['CN', 'ICBKCNBJXXX'],
  ['CN', 'PCBCCNBJXXX'],
  ['CN', 'ABOCCNBJXXX'],
  ['CN', 'BKCHCNBJXXX'],
  ['CN', 'COMMCNSHXXX'],
  ['US', 'CHASUS33XXX'],
  ['US', 'BOFAUS3NXXX'],
  ['US', 'CITIUS33XXX'],
  ['US', 'WFBIUS6SXXX'],
  ['US', 'IRVTUS3NXXX'],
  ['US', 'MSAMUS33XXX'],
  ['US', 'GOLDUS33XXX'],
  ['US', 'SBOSUS3NXXX'],
  ['GB', 'MIDLGB22XXX'],
  ['GB', 'BARCGB22XXX'],
  ['GB', 'SCBLGB2LXXX'],
  ['FR', 'BNPAFRPPXXX'],
  ['FR', 'AGRIFRPPXXX'],
  ['FR', 'BPCEFRPPXXX'],
  ['FR', 'SOGEFRPPXXX'],
  ['DE', 'DEUTDEFFXXX'],
  ['NL', 'INGBNL2AXXX'],
  ['ES', 'BSCHESMMXXX'],
  ['CH', 'UBSGCHZHXXX'],
  ['JP', 'MHCBJPJTXXX'],
  ['JP', 'BOTKJPJTXXX'],
  ['JP', 'SMBCJPJTXXX'],
  ['CA', 'ROYCCAT2XXX'],
  ['CA', 'TDOMCATTTOR'],
])('covers the November 2026 global systemic banking group represented by %s %s', (regionCode, id) => {
  const matches = institutionCatalog.filter((institution) => institution.regionCode === regionCode && institution.id === id);

  expect(matches).toHaveLength(1);
  expect(matches[0].category).toBeDefined();
});
// cspell:enable

// Domestic systemic coverage: CN and HK regulators, MAS, UK PRA O-SIIs, and US Federal Reserve Category I-IV firms.
// cspell:disable
it.each([
  [
    'CN',
    [
      'BKNBCN2NXXX',
      'BOJSCNBNXXX',
      'BJCNCNBJXXX',
      'NJCBCNBNXXX',
      'ZJCBCN2NXXX',
      'BOSHCNSHXXX',
      'ICBKCNBJXXX',
      'PCBCCNBJXXX',
      'ABOCCNBJXXX',
      'BKCHCNBJXXX',
      'COMMCNSHXXX',
      'PSBCCNBJXXX',
      'CMBCCNBSXXX',
      'MSBCCNBJXXX',
      'CIBKCNBJXXX',
      'SPDBCNSHXXX',
      'FJIBCNBAXXX',
      'SZDBCNBSXXX',
      'EVERCNBJXXX',
      'HXBKCNBJXXX',
      'GDBKCN22XXX',
    ],
  ],
  ['HK', ['HSBCHKHHXXX', 'BKCHHKHHXXX', 'SCBLHKHHXXX', 'HASEHKHHXXX', 'UBHKHKHHXXX']],
  ['SG', ['DBSSSGSGXXX', 'OCBCSGSGXXX', 'UOVBSGSGXXX', 'SCBLSG22XXX', 'CITISGSLXXX', 'HSBCSGS2XXX', 'MBBESGS2XXX']],
  [
    'GB',
    [
      'SBILGB2LXXX',
      'GSILGB2XXXX',
      'CHASGB22XXX',
      'LOYDGB2LXXX',
      'MLILGB3LXXX',
      'MSLNGB2XXXX',
      'NAIAGB21XXX',
      'NWBKGB2LXXX',
      'NOMAGB2LXXX',
      'ABBYGB2LXXX',
      'MIDLGB22XXX',
      'BARCGB22XXX',
      'SCBLGB2LXXX',
    ],
  ],
  [
    'US',
    [
      'CHASUS33XXX',
      'BOFAUS3NXXX',
      'IRVTUS3NXXX',
      'CITIUS33XXX',
      'GOLDUS33XXX',
      'MSAMUS33XXX',
      'SBOSUS3NXXX',
      'WFBIUS6SXXX',
      'CNORUS44XXX',
      '_AMEXUSNY',
      'HIBKUS44XXX',
      'CSCHUS6SXXX',
      'PNCCUS33XXX',
      'BRBTUS33XXX',
      'USBKUS44XXX',
      'ALLYUS31XXX',
      'CTZIUS33XXX',
      'FTBCUS3CXXX',
      'FCBTUS33XXX',
      'HUNTUS33XXX',
      'KEYBUS33XXX',
      'MANTUS33XXX',
      'UPNBUS44XXX',
      'SYFNUS33XXX',
    ],
  ],
])('covers the domestic systemic institution scope for %s', (regionCode, ids) => {
  for (const id of ids) {
    const matches = institutionCatalog.filter((institution) => institution.regionCode === regionCode && institution.id === id);

    expect(matches, id).toHaveLength(1);
    expect(matches[0].category).toBeDefined();
  }
});
// cspell:enable

it('resolves built-in institution display names by language with English fallback', () => {
  const institution = institutionCatalog.find((item) => item.id === 'ICBKCNBJXXX')!;

  expect(institutionDisplayName(institution, 'en')).toBe('ICBC');
  expect(institutionDisplayName(institution, 'zh-CN')).toBe('中国工商银行');
  expect(institutionDisplayName(institution, 'zh-TW')).toBe('中國工商銀行');
  expect(institutionDisplayName(institution, 'fr')).toBe('ICBC');
  expect(institutionDisplayName({ id: '_:LOCAL', regionCode: 'US', displayName: 'Local bank' }, 'zh-CN')).toBe('Local bank');
});
