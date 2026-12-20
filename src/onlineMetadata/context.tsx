import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { exchangeRateMap } from '../finance/customExchangeRates';
import { cryptocurrencyRates } from '../models/cryptocurrency';
import { fiatCurrencyRates } from '../models/fiatCurrency';
import { updateMetadata, metadataRequestTimeoutMs } from './client';
import { activeMetadata, decodeOnlineConfig, defaultOnlineConfig, metadataKinds, sourceUrl, type MetadataKind, type OnlineMetadataConfig } from './model';
import { readOnlineMetadata, saveOnlineMetadata } from './storage';

function useOnlineMetadataState() {
  const [state, setState] = useState(readOnlineMetadata);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<MetadataKind[]>([]);
  const [storageFailed, setStorageFailed] = useState(false);
  const [notice, setNotice] = useState<'success' | 'failure' | ''>('');
  const current = useRef(state);
  const request = useRef<AbortController | null>(null);

  const refresh = useCallback(async (only?: MetadataKind) => {
    const initial = current.current;
    if (
      !initial.config.enabled ||
      request.current ||
      !metadataKinds.some((kind) => (!only || kind === only) && initial.config.sources[kind].enabled && sourceUrl(initial.config, kind))
    ) {
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNotice('');
    const timeout = window.setTimeout(() => controller.abort(), metadataRequestTimeoutMs);
    try {
      const result = await updateMetadata(initial.config, controller.signal, only);
      if (current.current.config !== initial.config || request.current !== controller) {
        return;
      }
      const next = { ...initial, cache: { ...initial.cache, ...result.cache } };
      saveOnlineMetadata(next);
      current.current = next;
      setState(next);
      setFailed((previous) => [...previous.filter((kind) => only && kind !== only), ...result.failed]);
      setStorageFailed(false);
      setNotice(result.failed.length ? 'failure' : 'success');
    } catch {
      if (current.current.config === initial.config && request.current === controller) {
        setStorageFailed(true);
        setNotice('failure');
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, []);

  const configure = useCallback((config: OnlineMetadataConfig): boolean => {
    try {
      const next = { ...current.current, config: decodeOnlineConfig(config) };
      saveOnlineMetadata(next);
      request.current?.abort();
      request.current = null;
      current.current = next;
      setState(next);
      setBusy(false);
      setFailed([]);
      setStorageFailed(false);
      setNotice('');
      return true;
    } catch {
      setStorageFailed(true);
      setNotice('failure');
      return false;
    }
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [state.config, refresh]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const data = useMemo(() => activeMetadata(state), [state]);
  const rates = useMemo(
    () => ({
      ...fiatCurrencyRates(data.fiatCurrencies),
      ...exchangeRateMap(data.fiatCurrenciesRates),
      ...cryptocurrencyRates(data.cryptocurrencies),
      ...exchangeRateMap(data.cryptocurrenciesRates),
    }),
    [data]
  );
  return { ...state, data, rates, configure, refresh, busy, failed, storageFailed, notice };
}

type OnlineMetadataContextValue = ReturnType<typeof useOnlineMetadataState>;
const OnlineMetadataContext = createContext<OnlineMetadataContextValue | undefined>(undefined);

// Components also work in isolated tests and static previews without the provider.
const offline: OnlineMetadataContextValue = {
  config: defaultOnlineConfig(),
  cache: {},
  data: {},
  rates: {},
  configure: () => false,
  refresh: async () => {},
  busy: false,
  failed: [],
  storageFailed: false,
  notice: '',
};

export function OnlineMetadataProvider({ children }: { children: ComponentChildren }) {
  const value = useOnlineMetadataState();
  return <OnlineMetadataContext.Provider value={value}>{children}</OnlineMetadataContext.Provider>;
}

export function useOnlineMetadata(): OnlineMetadataContextValue {
  return useContext(OnlineMetadataContext) ?? offline;
}
