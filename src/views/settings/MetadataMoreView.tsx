import { useOnlineMetadata } from '../../onlineMetadata/context';
import { mergeAssetTypes, mergeCryptocurrencies, mergeFiatCurrencies, mergeUnitTypes } from '../../onlineMetadata/merge';
import { useAppRoute, routes } from '../../routing';
import { ArrowLeft, ArrowLeftRight, CircleDollarSign, Globe, Hash } from 'lucide-preact';
import { useRouteFocus } from '../../useRouteFocus';
import { CryptocurrencySettings } from '../../components/metadata/CryptocurrencySettings';
import { ExchangeRateSettings } from '../../components/metadata/ExchangeRateSettings';
import { FiatCurrencySettings } from '../../components/metadata/FiatCurrencySettings';
import { SettingsRow } from '../../components/settings/SettingsRow';
import { UnitTypeSettings } from '../../components/metadata/UnitTypeSettings';
import { useLanguage } from '../../language';
import type { CustomFiatCurrency } from '../../models/fiatCurrency';
import { cryptocurrencyRates } from '../../models/cryptocurrency';
import { assetUnits, cryptocurrencies, currencies, fiatCurrencies } from '../../models/metadata';
import type { SettingsViewProps } from './settingsTypes';

type Props = Pick<
  SettingsViewProps,
  'assets' | 'catalogs' | 'customAssetTypes' | 'customRates' | 'savingVault' | 'onSaveUnits' | 'onSaveFiatCurrencies' | 'onSaveCryptocurrencies' | 'onSaveRates'
> & { onBack: () => void };

export function MetadataMoreView({
  assets,
  catalogs,
  customAssetTypes = [],
  customRates = {},
  savingVault,
  onSaveUnits,
  onSaveFiatCurrencies,
  onSaveCryptocurrencies,
  onSaveRates,
  onBack,
}: Props) {
  const { t } = useLanguage();
  const online = useOnlineMetadata();
  const effectiveCryptocurrencies = mergeCryptocurrencies(catalogs?.cryptocurrencies, online.data.cryptocurrencies);
  const effectiveFiatCurrencies: readonly CustomFiatCurrency[] = mergeFiatCurrencies(catalogs?.fiatCurrencies, online.data.fiatCurrencies);
  const effectiveAssetTypes = mergeAssetTypes(customAssetTypes, online.data.assetTypes);
  const effectiveUnitTypes = mergeUnitTypes(catalogs?.unitTypes, online.data.unitTypes);
  const [route, navigate] = useAppRoute();
  const showUnits = route === routes.units;
  const unitsButton = useRouteFocus(showUnits);
  const showFiat = route === routes.fiat;
  const fiatButton = useRouteFocus(showFiat);
  const showCrypto = route === routes.cryptocurrencies;
  const cryptoButton = useRouteFocus(showCrypto);
  const showRates = route === routes.exchangeRates;
  const ratesButton = useRouteFocus(showRates);

  if (showUnits && onSaveUnits) {
    return (
      <UnitTypeSettings
        units={catalogs?.unitTypes ?? []}
        assets={assets}
        assetTypes={effectiveAssetTypes}
        saving={savingVault}
        onSave={onSaveUnits}
        onBack={() => {
          navigate(routes.metadata);
        }}
      />
    );
  }

  if (showFiat) {
    return (
      <FiatCurrencySettings
        fiatCurrencies={catalogs?.fiatCurrencies ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveFiatCurrencies}
        onBack={() => {
          navigate(routes.metadata);
        }}
      />
    );
  }

  if (showCrypto && onSaveCryptocurrencies) {
    return (
      <CryptocurrencySettings
        cryptocurrencies={catalogs?.cryptocurrencies ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveCryptocurrencies}
        onBack={() => {
          navigate(routes.metadata);
        }}
      />
    );
  }

  if (showRates && onSaveRates) {
    return (
      <ExchangeRateSettings
        rates={customRates}
        fallbackRates={cryptocurrencyRates(catalogs?.cryptocurrencies)}
        fiatCurrencies={effectiveFiatCurrencies}
        cryptocurrencies={effectiveCryptocurrencies}
        onSave={onSaveRates}
        onBack={() => {
          navigate(routes.metadata);
        }}
      />
    );
  }

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" onClick={onBack} aria-label={t.back}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2>{t.more}</h2>
        </div>
      </header>
      <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
        {onSaveUnits && (
          <SettingsRow
            ref={unitsButton}
            disabled={savingVault}
            onClick={() => navigate(routes.units)}
            value={assetUnits(effectiveUnitTypes).length}
            icon={Hash}
            label={t.unitTypes}
          />
        )}
        <SettingsRow
          ref={fiatButton}
          disabled={savingVault}
          onClick={() => navigate(routes.fiat)}
          icon={Globe}
          label={t.fiatCurrencies}
          value={fiatCurrencies(effectiveFiatCurrencies).length}
        />
        {onSaveCryptocurrencies && (
          <SettingsRow
            ref={cryptoButton}
            disabled={savingVault}
            onClick={() => navigate(routes.cryptocurrencies)}
            icon={CircleDollarSign}
            label={t.cryptocurrencies}
            value={cryptocurrencies(effectiveCryptocurrencies).length}
          />
        )}
        {onSaveRates && (
          <SettingsRow
            ref={ratesButton}
            disabled={savingVault}
            onClick={() => navigate(routes.exchangeRates)}
            value={currencies(effectiveFiatCurrencies, effectiveCryptocurrencies).length}
            icon={ArrowLeftRight}
            label={t.exchangeRates}
          />
        )}
      </div>
    </>
  );
}
