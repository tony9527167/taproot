import type { CustomFiatCurrency } from '../../../models/fiatCurrency';
import { metadataDisplayName } from '../../../models/metadataDisplayName';
import { Flag } from '../../../components/icons/Flag';
import { fiatCurrencyCodeToRegionCode } from '../../../preferences/homeRegion';
import { useLanguage } from '../../../i18n/language';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';

export function OnlineFiatCurrencyDetails({ currency, onClose }: { currency: CustomFiatCurrency; onClose: () => void }) {
  const { t, language = 'en' } = useLanguage();

  return (
    <>
      <dl class="metadata-details">
        <div>
          <dt>{t.currencyCode}</dt>
          <dd>{currency.code}</dd>
        </div>
        <div>
          <dt>{t.metadataName}</dt>
          <dd>{metadataDisplayName(currency.displayName, language)}</dd>
        </div>
        <div>
          <dt>{t.currencyPrecision}</dt>
          <dd>{currency.minorUnit}</dd>
        </div>
        <div>
          <dt>{t.regionFlags}</dt>
          <dd>
            <Flag code={fiatCurrencyCodeToRegionCode(currency.code) ?? '🏳️'} />
          </dd>
        </div>
        {currency.rate && (
          <div>
            <dt>{t.exchangeRateValue}</dt>
            <dd>{currency.rate}</dd>
          </div>
        )}
      </dl>
      <OnlineMetadataDetails kind="fiatCurrencies" />
      <div class="modal-action">
        <button class="btn" type="button" onClick={onClose}>
          {t.close}
        </button>
      </div>
    </>
  );
}
