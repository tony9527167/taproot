import { Globe, Monitor, Moon, Sun } from 'lucide-preact';
import { useEffect, useState } from 'preact/hooks';

import { formatPageTitle, pageLabelForRoute } from '@/app/routing/pageTitle';
import { routes, useAppRoute } from '@/app/routing/routing';
import { useRoutePresentation } from '@/app/routing/useRoutePresentation';
import { appName, sourceCodeUrl } from '@/configs';
import { AssetsView, type AssetGrouping } from '@/features/assets/AssetsView';
import { OverviewView } from '@/features/overview/OverviewView';
import { LazySettingsView } from '@/features/settings/LazySettingsView';
import { isCurrencyAvailable } from '@/finance/currencyAvailability';
import { effectiveExchangeRates } from '@/finance/effectiveExchangeRates';
import { type LanguagePreference } from '@/i18n/i18n';
import { useLanguage } from '@/i18n/language';
import type { AssetCurrency } from '@/models/assetCurrency';
import { cryptocurrencyRates } from '@/models/cryptocurrency';
import { replaceSnapshotDate } from '@/models/snapshot';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { mergeAssetTypes, mergeCryptocurrencies, mergeFiatCurrencies, mergeInstitutions, mergeUnitTypes } from '@/onlineMetadata/merge';
import { readSnapshotCycleDay, readSnapshotInterval, saveSnapshotCycleDay, saveSnapshotInterval, snapshotComparison } from '@/preferences/automaticSnapshots';
import { currencyForRegion, readHomeRegion, saveHomeRegion } from '@/preferences/homeRegion';
import { readPrimaryCurrency, savePrimaryCurrency } from '@/preferences/primaryCurrency';
import { type ThemePreference } from '@/preferences/theme';
import { useThemePreference } from '@/preferences/useThemePreference';
import { useVault, VaultStateError, VaultStateLoading, VaultStateLocked, VaultStateReady } from '@/vault/useVault';
import { updateDocumentMetadata } from './documentMetadata';

import './app.css';

const ViewOverview = routes.overview;
const ViewAssets = routes.assets;
const ViewSettings = routes.settings;

export function App() {
  const online = useOnlineMetadata();
  const [primaryCurrency, setPrimaryCurrency] = useState(readPrimaryCurrency);
  const [homeRegion, setHomeRegion] = useState(readHomeRegion);
  const [route, setActiveView] = useAppRoute();
  const activeView = route.startsWith(ViewSettings) ? ViewSettings : route;
  const [addAssetRequested, setAddAssetRequested] = useState(false);
  const [assetQuery, setAssetQuery] = useState('');
  const [assetGrouping, setAssetGrouping] = useState<AssetGrouping>('type');

  const notifyPageReady = useRoutePresentation(route, activeView);

  const { themePreference, setThemePreference } = useThemePreference();
  const { languagePreference, setLanguagePreference, language, t } = useLanguage();

  useEffect(() => {
    updateDocumentMetadata(formatPageTitle(pageLabelForRoute(route, t)), t.appDescription, language);
  }, [route, language, t]);

  const ThemeIcon = themePreference === 'system' ? Monitor : themePreference === 'light' ? Sun : Moon;
  const shortThemeLabel = themePreference === 'system' ? t.auto : themePreference === 'light' ? t.light : t.dark;
  const shortLanguageLabel = language === 'en' ? 'EN' : language === 'zh-TW' ? '繁' : '简';

  const [snapshotCycleDay, setSnapshotCycleDay] = useState(readSnapshotCycleDay);
  const [snapshotInterval, setSnapshotInterval] = useState(readSnapshotInterval);
  const {
    state: vaultState,
    autoSnapshotFailed,
    savingVault,
    saveVaultError,
    saveAssets,
    saveCustomAssetTypes,
    saveCustomInstitutions,
    saveCustomUnits,
    saveFiatCurrencies,
    saveCryptocurrencies,
    captureDueSnapshot,
    clearSnapshotHistory,
    saveCustomExchangeRates,
  } = useVault(
    { interval: snapshotInterval, cycleStartDay: snapshotCycleDay, currency: primaryCurrency, customRates: online.rates },
    online.data.cryptocurrencies
  );

  const customRates = vaultState.status === 'ready' ? (vaultState.catalogs?.exchangeRates ?? {}) : {};
  const catalogs = vaultState.status === 'ready' ? vaultState.catalogs : {};
  const fiatCurrencies = mergeFiatCurrencies(catalogs?.fiatCurrencies, online.data.fiatCurrencies);
  const cryptocurrencies = mergeCryptocurrencies(catalogs?.cryptocurrencies, online.data.cryptocurrencies);
  const effectiveRates = effectiveExchangeRates(catalogs, online.rates);
  const thisYear = new Date().getFullYear();
  const changePrimaryCurrency = (currency: AssetCurrency) => {
    if (!isCurrencyAvailable(currency, effectiveRates, fiatCurrencies, cryptocurrencies)) {
      return;
    }
    setPrimaryCurrency(currency);
    savePrimaryCurrency(currency);
  };

  return (
    <div class="app-shell">
      <aside class="sidebar">
        <h1 class="brand">
          <img src="/logo.svg" alt={`${appName} logo`} />
          <span>{appName}</span>
        </h1>

        <div class="preference-switches">
          <label class="theme-switch preference-control">
            <ThemeIcon class="preference-icon" size={16} aria-hidden="true" />
            <span class="preference-value">{shortThemeLabel}</span>
            <select
              class="select select-xs preference-select"
              aria-label={t.theme}
              value={themePreference}
              onChange={(e) => setThemePreference(e.currentTarget.value as ThemePreference)}
            >
              <option value="system">{t.auto}</option>
              <option value="light">{t.light}</option>
              <option value="dark">{t.dark}</option>
            </select>
          </label>

          <label class="language-switch preference-control">
            <Globe class="preference-icon" size={16} aria-hidden="true" />
            <span class="preference-value">{shortLanguageLabel}</span>
            <select
              class="select select-xs preference-select"
              aria-label={t.language}
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.currentTarget.value as LanguagePreference)}
            >
              <option value="system">{t.system}</option>
              <option value="en">English</option>
              <option value="zh-CN">简体中文</option>
              <option value="zh-TW">繁體中文</option>
            </select>
          </label>
        </div>

        <nav aria-label={t.mainNavigation}>
          <ul class="menu">
            <li>
              <a href={`#${ViewOverview}`} aria-current={activeView == ViewOverview ? 'page' : undefined}>
                {t.overview}
              </a>
            </li>

            <li>
              <a
                href={`#${ViewAssets}`}
                aria-current={activeView == ViewAssets ? 'page' : undefined}
                onClick={() => {
                  setAddAssetRequested(false);
                }}
              >
                {t.assets}
              </a>
            </li>

            <li>
              <a href={`#${ViewSettings}`} aria-current={activeView == ViewSettings ? 'page' : undefined}>
                {t.settings}
              </a>
            </li>
          </ul>
        </nav>
      </aside>

      <main class="main-content">
        {vaultState.status === VaultStateLoading && <p role="status">{t.loading}</p>}

        {vaultState.status === VaultStateError && <p role="alert">{t.vaultLoadFailed}</p>}

        {vaultState.status === VaultStateLocked && <p role="status">{t.vaultLocked}</p>}

        {vaultState.status === VaultStateReady && (
          <>
            {autoSnapshotFailed && (
              <p role="alert" class="alert alert-error mb-4">
                {t.autoSnapshotFailed}
              </p>
            )}{' '}
            {activeView === ViewOverview && (
              <OverviewView
                fiatCurrencies={fiatCurrencies}
                cryptocurrencies={cryptocurrencies}
                customAssetTypes={mergeAssetTypes(vaultState.customAssetTypes, online.data.assetTypes)}
                snapshots={vaultState.snapshots}
                saving={savingVault}
                onVisit={(trigger) => {
                  void captureDueSnapshot(trigger);
                }}
                onCapture={(snapshot) =>
                  saveAssets(
                    vaultState.assets,
                    undefined,
                    replaceSnapshotDate(vaultState.snapshots, { ...snapshot, comparison: snapshotComparison(vaultState.assets, effectiveRates) })
                  )
                }
                rates={effectiveRates}
                customRateCodes={Object.keys({ ...cryptocurrencyRates(vaultState.catalogs?.cryptocurrencies), ...customRates })}
                primaryCurrency={primaryCurrency}
                onPrimaryCurrencyChange={changePrimaryCurrency}
                assets={vaultState.assets}
                onAddAsset={() => {
                  setAddAssetRequested(true);
                  setActiveView(ViewAssets);
                }}
              />
            )}
            {activeView === ViewAssets && (
              <AssetsView
                primaryCurrency={primaryCurrency}
                rates={effectiveRates}
                customAssetTypes={mergeAssetTypes(vaultState.customAssetTypes, online.data.assetTypes)}
                customInstitutions={mergeInstitutions(vaultState.customInstitutions, online.data.institutions)}
                customUnits={mergeUnitTypes(vaultState.catalogs?.unitTypes, online.data.unitTypes)}
                fiatCurrencies={mergeFiatCurrencies(vaultState.catalogs?.fiatCurrencies, online.data.fiatCurrencies)}
                cryptocurrencies={mergeCryptocurrencies(vaultState.catalogs?.cryptocurrencies, online.data.cryptocurrencies)}
                newAssetCurrency={currencyForRegion(homeRegion)}
                initiallyEditing={addAssetRequested}
                query={assetQuery}
                onQueryChange={setAssetQuery}
                grouping={assetGrouping}
                onGroupingChange={setAssetGrouping}
                assets={vaultState.assets}
                savingVault={savingVault}
                saveVaultError={saveVaultError}
                saveAssets={saveAssets}
              />
            )}
            {activeView === ViewSettings && (
              <LazySettingsView
                onReady={notifyPageReady}
                snapshotCycleDay={snapshotCycleDay}
                onSnapshotCycleDayChange={(day) => {
                  saveSnapshotCycleDay(day);
                  setSnapshotCycleDay(day);
                }}
                onClearHistory={clearSnapshotHistory}
                snapshotInterval={snapshotInterval}
                onSnapshotIntervalChange={(interval) => {
                  saveSnapshotInterval(interval);
                  setSnapshotInterval(interval);
                }}
                snapshots={vaultState.snapshots}
                customAssetTypes={vaultState.customAssetTypes}
                customInstitutions={vaultState.customInstitutions}
                catalogs={vaultState.catalogs}
                onSaveUnitTypes={saveCustomUnits}
                onSaveFiatCurrencies={saveFiatCurrencies}
                onSaveCryptocurrencies={saveCryptocurrencies}
                onSaveAssetTypes={saveCustomAssetTypes}
                onSaveInstitutions={saveCustomInstitutions}
                customRates={customRates}
                onSaveRates={saveCustomExchangeRates}
                primaryCurrency={primaryCurrency}
                onPrimaryCurrencyChange={changePrimaryCurrency}
                homeRegion={homeRegion}
                onHomeRegionChange={(region) => {
                  setHomeRegion(region);
                  saveHomeRegion(region);
                }}
                assets={vaultState.assets}
                savingVault={savingVault}
                saveVaultError={saveVaultError}
                saveAssets={saveAssets}
              />
            )}
          </>
        )}
      </main>

      <footer class="page-footer">
        <p>
          &copy; {thisYear} {appName}. {t.allRightsReserved}
        </p>
        <p class="page-footer-meta">
          <span>{t.version} 2026.12</span>
          <a href={sourceCodeUrl} target="_blank" rel="noopener noreferrer">
            {t.sourceCode}
          </a>
        </p>
      </footer>
    </div>
  );
}
