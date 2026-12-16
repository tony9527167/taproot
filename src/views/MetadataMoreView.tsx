import { ArrowLeft, ArrowLeftRight, Bitcoin, CircleDollarSign, Flag as FlagIcon, Globe, Hash } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CryptocurrencySettings } from '../components/CryptocurrencySettings';
import { ExchangeRateSettings } from '../components/ExchangeRateSettings';
import { FiatCurrencySettings } from '../components/FiatCurrencySettings';
import { SettingsRow } from '../components/SettingsRow';
import { UnitTypeSettings } from '../components/UnitTypeSettings';
import { useLanguage } from '../language';
import { builtinCurrencies } from '../models/currency';
import { cryptocurrencyRates } from '../models/cryptocurrency';
import { assetUnits, cryptocurrencies, currencies } from '../models/metadata';
import { CryptoIconsView } from './CryptoIconsView';
import { RegionFlagsView } from './RegionFlagsView';
import type { SettingsViewProps } from './settingsTypes';

type Props = Pick<
  SettingsViewProps,
  'assets' | 'catalogs' | 'customAssetTypes' | 'customRates' | 'savingVault' | 'onSaveUnits' | 'onSaveCryptocurrencies' | 'onSaveRates'
> & { onBack: () => void };

export function MetadataMoreView({
  assets,
  catalogs,
  customAssetTypes = [],
  customRates = {},
  savingVault,
  onSaveUnits,
  onSaveCryptocurrencies,
  onSaveRates,
  onBack,
}: Props) {
  const { t } = useLanguage();
  const [showUnits, setShowUnits] = useState(false);
  const unitsButton = useRef<HTMLButtonElement>(null);
  const restoreUnitsFocus = useRef(false);
  const [showFiat, setShowFiat] = useState(false);
  const fiatButton = useRef<HTMLButtonElement>(null);
  const restoreFiatFocus = useRef(false);
  const [showCrypto, setShowCrypto] = useState(false);
  const cryptoButton = useRef<HTMLButtonElement>(null);
  const restoreCryptoFocus = useRef(false);
  const [showRates, setShowRates] = useState(false);
  const ratesButton = useRef<HTMLButtonElement>(null);
  const restoreRatesFocus = useRef(false);
  const [showRegionFlags, setShowRegionFlags] = useState(false);
  const regionFlagsButton = useRef<HTMLButtonElement>(null);
  const restoreRegionFlagsFocus = useRef(false);
  const [showCryptoIcons, setShowCryptoIcons] = useState(false);
  const cryptoIconsButton = useRef<HTMLButtonElement>(null);
  const restoreCryptoIconsFocus = useRef(false);

  useEffect(() => {
    if (!showUnits && restoreUnitsFocus.current) {
      unitsButton.current?.focus();
      restoreUnitsFocus.current = false;
    }
  }, [showUnits]);

  useEffect(() => {
    if (!showFiat && restoreFiatFocus.current) {
      fiatButton.current?.focus();
      restoreFiatFocus.current = false;
    }
  }, [showFiat]);

  useEffect(() => {
    if (!showCrypto && restoreCryptoFocus.current) {
      cryptoButton.current?.focus();
      restoreCryptoFocus.current = false;
    }
  }, [showCrypto]);

  useEffect(() => {
    if (!showRates && restoreRatesFocus.current) {
      ratesButton.current?.focus();
      restoreRatesFocus.current = false;
    }
  }, [showRates]);

  useEffect(() => {
    if (!showRegionFlags && restoreRegionFlagsFocus.current) {
      regionFlagsButton.current?.focus();
      restoreRegionFlagsFocus.current = false;
    }
  }, [showRegionFlags]);

  useEffect(() => {
    if (!showCryptoIcons && restoreCryptoIconsFocus.current) {
      cryptoIconsButton.current?.focus();
      restoreCryptoIconsFocus.current = false;
    }
  }, [showCryptoIcons]);

  if (showUnits && onSaveUnits) {
    return (
      <UnitTypeSettings
        units={catalogs?.unitTypes ?? []}
        assets={assets}
        assetTypes={customAssetTypes}
        saving={savingVault}
        onSave={onSaveUnits}
        onBack={() => {
          restoreUnitsFocus.current = true;
          setShowUnits(false);
        }}
      />
    );
  }

  if (showFiat) {
    return (
      <FiatCurrencySettings
        onBack={() => {
          restoreFiatFocus.current = true;
          setShowFiat(false);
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
          restoreCryptoFocus.current = true;
          setShowCrypto(false);
        }}
      />
    );
  }

  if (showRates && onSaveRates) {
    return (
      <ExchangeRateSettings
        rates={customRates}
        fallbackRates={cryptocurrencyRates(catalogs?.cryptocurrencies)}
        cryptocurrencies={catalogs?.cryptocurrencies}
        onSave={onSaveRates}
        onBack={() => {
          restoreRatesFocus.current = true;
          setShowRates(false);
        }}
      />
    );
  }

  if (showRegionFlags) {
    return (
      <RegionFlagsView
        onBack={() => {
          restoreRegionFlagsFocus.current = true;
          setShowRegionFlags(false);
        }}
      />
    );
  }

  if (showCryptoIcons) {
    return (
      <CryptoIconsView
        onBack={() => {
          restoreCryptoIconsFocus.current = true;
          setShowCryptoIcons(false);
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
            onClick={() => setShowUnits(true)}
            value={assetUnits(catalogs?.unitTypes).length}
            icon={Hash}
            label={t.unitTypes}
          />
        )}
        <SettingsRow
          ref={fiatButton}
          disabled={savingVault}
          onClick={() => setShowFiat(true)}
          icon={Globe}
          label={t.fiatCurrencies}
          value={builtinCurrencies.length}
        />
        {onSaveCryptocurrencies && (
          <SettingsRow
            ref={cryptoButton}
            disabled={savingVault}
            onClick={() => setShowCrypto(true)}
            icon={CircleDollarSign}
            label={t.cryptocurrencies}
            value={cryptocurrencies(catalogs?.cryptocurrencies).length}
          />
        )}
        {onSaveRates && (
          <SettingsRow
            ref={ratesButton}
            disabled={savingVault}
            onClick={() => setShowRates(true)}
            value={currencies(catalogs?.cryptocurrencies).length}
            icon={ArrowLeftRight}
            label={t.exchangeRates}
          />
        )}
        <SettingsRow ref={regionFlagsButton} disabled={savingVault} onClick={() => setShowRegionFlags(true)} icon={FlagIcon} label={t.regionFlags} />
        <SettingsRow ref={cryptoIconsButton} disabled={savingVault} onClick={() => setShowCryptoIcons(true)} icon={Bitcoin} label={t.cryptoIcons} />
      </div>
    </>
  );
}
