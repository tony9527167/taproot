import { mergeVaultDocuments } from '../storage/mergeImport';
import { exportIosVault, importIosVault, inspectIosVault } from '../storage/iosVault';
import { CsvCompatibilityError, exportAssetCsv, importAssetCsv } from '../storage/assetCsv';
import type { VaultCatalogs } from '../models/customUnitType';
import type { Institution } from '../models/institution';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import { defaultDateFormat, localDateTime } from '../dateFormat';
import type { Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import type { Asset } from '../models/asset';
import { exportBackup, exportMetadataBackup, isMetadataBackup, importBackupDocument, parseBackup, MAX_BACKUP_BYTES } from '../storage/vaultBackup';
import type { SettingsViewProps } from './settingsTypes';

type Action = 'date' | 'currency' | 'region' | 'export' | 'import' | 'confirm' | null;

export function useSettingsActions({
  assets,
  savingVault,
  saveAssets,
  customAssetTypes = [],
  snapshots = [],
  customInstitutions,
  catalogs,
  primaryCurrency,
}: Pick<
  SettingsViewProps,
  'assets' | 'savingVault' | 'saveAssets' | 'customAssetTypes' | 'snapshots' | 'customInstitutions' | 'catalogs' | 'primaryCurrency'
>) {
  const { t, dateFormat = defaultDateFormat } = useLanguage();
  const [metadataOnly, setMetadataOnly] = useState(false);
  const [metadataDownloaded, setMetadataDownloaded] = useState(false);
  const [action, setAction] = useState<Action>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [exportFormat, setExportFormat] = useState<'web' | 'csv' | 'tdf'>('web');
  const [password, setPassword] = useState('');
  const [iosBackup, setIosBackup] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [backup, setBackup] = useState('');
  const [pendingCatalogs, setPendingCatalogs] = useState<VaultCatalogs | undefined>();
  const [pendingInstitutions, setPendingInstitutions] = useState<Institution[] | undefined>();
  const [pendingHistory, setPendingHistory] = useState<Snapshot[]>([]);
  const [pendingTypes, setPendingTypes] = useState<CustomAssetType[]>([]);
  const [pending, setPending] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [restored, setRestored] = useState(false);
  const working = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (action === null) return;
    const previousFocus = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [action]);

  useEffect(() => {
    if (!restored) return;
    const timer = window.setTimeout(() => setRestored(false), 5000);
    return () => window.clearTimeout(timer);
  }, [restored]);

  useEffect(() => {
    setMetadataDownloaded(false);
  }, [password]);

  useEffect(() => {
    if (!metadataDownloaded) return;
    const timer = window.setTimeout(() => setMetadataDownloaded(false), 5000);
    return () => window.clearTimeout(timer);
  }, [metadataDownloaded]);

  function close() {
    if (working.current || savingVault) return;
    setAction(null);
    setMetadataOnly(false);
    setMetadataDownloaded(false);
    setPassword('');
    setBackup('');
    setIosBackup(null);
    setPending([]);
    setPendingTypes([]);
    setPendingHistory([]);
    setPendingInstitutions(undefined);
    setPendingCatalogs(undefined);
    setImportMode('replace');
    setError('');
  }

  async function run(task: () => Promise<void>) {
    if (working.current || savingVault) return;
    working.current = true;
    setBusy(true);
    setError('');
    setRestored(false);
    try {
      await task();
    } catch (error) {
      setError(error instanceof CsvCompatibilityError ? t.csvCompatibilityHint : t.backupFailed);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function download() {
    await run(async () => {
      const text =
        exportFormat === 'csv'
          ? exportAssetCsv(assets, snapshots)
          : exportFormat === 'tdf'
            ? await exportIosVault(
                {
                  assets: [...assets],
                  customAssetTypes: [...customAssetTypes],
                  snapshots: [...snapshots],
                  customInstitutions: customInstitutions ? [...customInstitutions] : undefined,
                  catalogs,
                },
                password,
                primaryCurrency
              )
            : await exportBackup(assets, password, customAssetTypes, snapshots, customInstitutions, catalogs);
      const url = URL.createObjectURL(
        new Blob([text], { type: exportFormat === 'csv' ? 'text/csv;charset=utf-8' : exportFormat === 'tdf' ? 'application/octet-stream' : 'application/json' })
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `taproot-backup-${localDateTime(Date.now(), dateFormat).split(' ')[0].replaceAll('/', '-')}.${exportFormat === 'csv' ? 'csv' : exportFormat === 'tdf' ? 'tdf' : 'json'}`;
      document.body.append(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setPassword('');
      setAction(null);
    });
  }

  async function downloadMetadata() {
    if (!password) return;
    await run(async () => {
      const text = await exportMetadataBackup(
        {
          assets: [],
          customAssetTypes: [...customAssetTypes],
          snapshots: [...snapshots],
          customInstitutions: customInstitutions ? [...customInstitutions] : undefined,
          catalogs,
        },
        password
      );
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `taproot-metadata-${localDateTime(Date.now(), dateFormat).split(' ')[0].replaceAll('/', '-')}.json`;
      document.body.append(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setMetadataDownloaded(true);
    });
  }

  async function selectFile(file: File) {
    await run(async () => {
      setImportMode('replace');
      setMetadataOnly(false);
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup too large.');
      if (file.name.toLowerCase().endsWith('.tdf')) {
        const data = new Uint8Array(await file.arrayBuffer());
        inspectIosVault(data);
        setIosBackup(data);
        setBackup('');
        setPassword('');
        setAction('import');
        return;
      }
      setIosBackup(null);
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const document = importAssetCsv(text);
        setPending(document.assets);
        setPendingTypes([...customAssetTypes]);
        setPendingHistory(document.snapshots);
        setPendingInstitutions(customInstitutions ? [...customInstitutions] : []);
        setPendingCatalogs(catalogs ?? {});
        setAction('confirm');
        return;
      }
      const onlyMetadata = isMetadataBackup(text);
      setMetadataOnly(onlyMetadata);
      if (onlyMetadata) setImportMode('merge');
      const envelope = parseBackup(text);
      if ('payload' in envelope) {
        const document = await importBackupDocument(text);
        setPending(document.assets);
        setPendingTypes(document.customAssetTypes);
        setPendingHistory(document.snapshots);
        setPendingInstitutions(document.customInstitutions ?? []);
        setPendingCatalogs(document.catalogs ?? {});
        setAction('confirm');
      } else {
        setBackup(text);
        setPassword('');
        setAction('import');
      }
    });
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (action === 'export') {
      await download();
    } else if (action === 'import') {
      if (!password) return;
      await run(async () => {
        const document = iosBackup ? await importIosVault(iosBackup, password) : await importBackupDocument(backup, password);
        setPending(document.assets);
        setPendingTypes(document.customAssetTypes);
        setPendingHistory(document.snapshots);
        setPendingInstitutions(document.customInstitutions ?? []);
        setPendingCatalogs(document.catalogs ?? {});
        setPassword('');
        setBackup('');
        setIosBackup(null);
        setAction('confirm');
      });
    } else if (action === 'confirm') {
      await run(async () => {
        const incoming = {
          assets: pending,
          customAssetTypes: pendingTypes,
          snapshots: pendingHistory,
          customInstitutions: pendingInstitutions,
          catalogs: pendingCatalogs,
        };
        if (metadataOnly && pending.length) throw new Error('Metadata backup contains assets.');
        const document =
          metadataOnly || importMode === 'merge'
            ? mergeVaultDocuments(
                {
                  assets: [...assets],
                  customAssetTypes: [...customAssetTypes],
                  snapshots: [...snapshots],
                  customInstitutions: customInstitutions ? [...customInstitutions] : undefined,
                  catalogs,
                },
                incoming
              )
            : incoming;
        const extended =
          metadataOnly ||
          importMode === 'merge' ||
          pendingInstitutions?.length ||
          customInstitutions?.length ||
          catalogs ||
          (pendingCatalogs && Object.keys(pendingCatalogs).length);
        if (
          await (extended
            ? saveAssets(document.assets, document.customAssetTypes, document.snapshots, false, document.customInstitutions ?? [], document.catalogs ?? {})
            : saveAssets(document.assets, document.customAssetTypes, document.snapshots))
        ) {
          setPending([]);
          setPendingTypes([]);
          setPendingHistory([]);
          setPendingInstitutions(undefined);
          setPendingCatalogs(undefined);
          setAction(null);
          setRestored(true);
        }
      });
    }
  }

  const existingIDs = new Set(assets.map((asset) => asset.id.toLowerCase()));
  const addedCount = pending.filter((asset) => !existingIDs.has(asset.id.toLowerCase())).length;

  return {
    action,
    setAction,
    importMode,
    setImportMode,
    currentAssetCount: assets.length,
    addedCount,
    updatedCount: pending.length - addedCount,
    exportFormat,
    setExportFormat,
    password,
    setPassword,
    pending,
    pendingTypes,
    pendingInstitutions,
    pendingCatalogs,
    metadataOnly,
    metadataDownloaded,
    downloadMetadata,
    pendingHistory,
    busy,
    error,
    setError,
    restored,
    setRestored,
    fileInput,
    dialog,
    close,
    selectFile,
    submit,
  };
}
