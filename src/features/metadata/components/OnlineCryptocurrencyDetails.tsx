import type { CustomCryptocurrency } from '../../../models/cryptocurrency';
import { metadataDisplayName } from '../../../models/metadataDisplayName';
import { useLanguage } from '../../../i18n/language';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';

export function OnlineCryptocurrencyDetails({ currency, onClose }: { currency: CustomCryptocurrency; onClose: () => void }) {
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
          <dd>{currency.decimals}</dd>
        </div>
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
