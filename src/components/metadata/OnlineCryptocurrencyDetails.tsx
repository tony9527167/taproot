import type { CustomCryptocurrency } from '../../models/cryptocurrency';
import { useLanguage } from '../../language';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';

export function OnlineCryptocurrencyDetails({ currency, onClose }: { currency: CustomCryptocurrency; onClose: () => void }) {
  const { t } = useLanguage();

  return (
    <>
      <dl class="metadata-details">
        <div>
          <dt>{t.currencyCode}</dt>
          <dd>{currency.code}</dd>
        </div>
        <div>
          <dt>{t.metadataName}</dt>
          <dd>{currency.name}</dd>
        </div>
        <div>
          <dt>{t.currencyPrecision}</dt>
          <dd>{currency.minorUnit}</dd>
        </div>
        {currency.rate && (
          <div>
            <dt>{t.exchangeRateValue}</dt>
            <dd>
              USD 100 = {currency.code} {currency.rate}
            </dd>
          </div>
        )}
      </dl>
      <OnlineMetadataDetails kind="cryptocurrencies" />
      <div class="modal-action">
        <button class="btn" type="button" onClick={onClose}>
          {t.close}
        </button>
      </div>
    </>
  );
}
