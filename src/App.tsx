import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppView,
  FileChecksums,
  IsoMetadata,
  LogEntry,
  LogLevel,
  RufusConfig,
  TargetDevice,
  WindowsUxOptions,
} from './types/bootforge';
import {
  DEFAULT_DEVICES,
  GB,
  computeAdvisories,
  formatBytes,
  formatPartitionSchemeLabel,
  formatTargetSystemLabel,
  getAllowedFileSystems,
  getClusterSizesForFs,
  getPresetConfig,
  sanitizeVolumeLabel,
} from './lib/formatRules';
import { parseImageFile } from './lib/isoParser';
import { computeFileChecksums } from './lib/hashEngine';
import { RufusPanel } from './components/RufusPanel';
import { InspectorPanel } from './components/InspectorPanel';
import { ChecksumsView } from './components/ChecksumsView';
import { ExportView } from './components/ExportView';
import { LogView } from './components/LogView';
import {
  AboutModal,
  ConfirmFormatModal,
  DownloadIsoModal,
  IsoHybridModal,
  SettingsModal,
  WindowsUxModal,
} from './components/RufusModals';

interface DirectoryHandleLike {
  name: string;
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

const INITIAL_CONFIG: RufusConfig = {
  deviceId: DEFAULT_DEVICES[0].id,
  bootSelection: 'iso',
  imageOption: 'standard',
  persistenceGB: 0,
  partitionScheme: 'GPT',
  targetSystem: 'UEFI_NON_CSM',
  listUsbHardDrives: false,
  oldBiosFixes: false,
  useRufusMbr: false,
  biosId: '0x80',
  volumeLabel: 'BOOTABLE',
  fileSystem: 'NTFS',
  clusterSizeBytes: 4096,
  quickFormat: true,
  createExtendedLabel: true,
  checkBadBlocks: false,
  badBlockPasses: 1,
  writeMode: 'iso',
  windowsUx: {
    bypassHardwareChecks: true,
    removeOnlineAccount: true,
    createLocalAccount: false,
    localUsername: 'Admin',
    setRegionalOptions: true,
    disableDataCollection: true,
    disableBitLocker: true,
  },
};

export default function App() {
  const [view, setView] = useState<AppView>('creator');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bootforge_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [autoHash, setAutoHash] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bootforge_autohash') !== 'false';
    } catch {
      return true;
    }
  });

  const [devices, setDevices] = useState<TargetDevice[]>(DEFAULT_DEVICES);
  const [connectedHandle, setConnectedHandle] = useState<DirectoryHandleLike | null>(null);
  const [config, setConfig] = useState<RufusConfig>(INITIAL_CONFIG);
  const [iso, setIso] = useState<IsoMetadata | null>(null);
  const [checksums, setChecksums] = useState<FileChecksums | null>(null);
  const [hashHistory, setHashHistory] = useState<FileChecksums[]>(() => {
    try {
      const raw = localStorage.getItem('bootforge_hash_history');
      return raw ? (JSON.parse(raw) as FileChecksums[]) : [];
    } catch {
      return [];
    }
  });
  const [isHashing, setIsHashing] = useState(false);
  const [hashProgress, setHashProgress] = useState(0);
  const [expectedHash, setExpectedHash] = useState('');
  const hashAbortRef = useRef<AbortController | null>(null);

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: nowTime(),
      level: 'info',
      message: 'BootForge initialized. Ready to inspect ISO images and configure bootable USB options.',
    },
    {
      id: 'init-2',
      timestamp: nowTime(),
      level: 'info',
      message: 'Found 4 USB flash drive profiles (toggle "List USB Hard Drives" to show external HDDs).',
    },
  ]);

  // Execution state
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('READY');
  const [statusKind, setStatusKind] = useState<'idle' | 'running' | 'done' | 'cancelled' | 'error'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speedMBps, setSpeedMBps] = useState(0);
  const runTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);

  // Modals
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showWindowsUxModal, setShowWindowsUxModal] = useState<'edit' | 'start-flow' | null>(null);
  const [showIsoHybridModal, setShowIsoHybridModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  // Non-blocking toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const addLog = useCallback((level: LogLevel, message: string) => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, timestamp: nowTime(), level, message },
      ...prev.slice(0, 399),
    ]);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('bootforge_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('bootforge_autohash', String(autoHash));
    } catch {
      // ignore
    }
  }, [autoHash]);

  useEffect(() => {
    try {
      localStorage.setItem('bootforge_hash_history', JSON.stringify(hashHistory.slice(0, 20)));
    } catch {
      // ignore
    }
  }, [hashHistory]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (runTimerRef.current) window.clearInterval(runTimerRef.current);
      if (elapsedTimerRef.current) window.clearInterval(elapsedTimerRef.current);
      hashAbortRef.current?.abort();
    };
  }, []);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === config.deviceId) || devices[0],
    [devices, config.deviceId],
  );

  // Enforce authentic Rufus FileSystem / ClusterSize / Label constraints when options change
  const updateConfig = useCallback(
    (patch: Partial<RufusConfig>) => {
      setConfig((prev) => {
        const next: RufusConfig = { ...prev, ...patch };
        const dev = devices.find((d) => d.id === next.deviceId) || devices[0];

        // Log partition scheme or target system changes clearly
        if (patch.partitionScheme && patch.partitionScheme !== prev.partitionScheme) {
          addLog('info', `Partition scheme set to ${formatPartitionSchemeLabel(patch.partitionScheme)}.`);
        }
        if (patch.targetSystem && patch.targetSystem !== prev.targetSystem) {
          addLog('info', `Target system set to ${formatTargetSystemLabel(patch.targetSystem)}.`);
        }

        const allowed = getAllowedFileSystems(dev.sizeBytes, next.bootSelection, iso, next.imageOption);
        if (!allowed.some((a) => a.fs === next.fileSystem)) {
          const def = allowed.find((a) => a.isDefault) || allowed[0];
          next.fileSystem = def.fs;
        }

        const clusters = getClusterSizesForFs(next.fileSystem, dev.sizeBytes);
        if (!clusters.some((c) => c.bytes === next.clusterSizeBytes)) {
          const defCluster = clusters.find((c) => c.isDefault) || clusters[0];
          next.clusterSizeBytes = defCluster.bytes;
        }

        next.volumeLabel = sanitizeVolumeLabel(next.volumeLabel, next.fileSystem);
        return next;
      });
    },
    [devices, iso, addLog],
  );

  const updateWindowsUx = useCallback((patch: Partial<WindowsUxOptions>) => {
    setConfig((prev) => ({
      ...prev,
      windowsUx: { ...prev.windowsUx, ...patch },
    }));
  }, []);

  const runChecksums = useCallback(
    async (file: File) => {
      hashAbortRef.current?.abort();
      const ctrl = new AbortController();
      hashAbortRef.current = ctrl;

      setIsHashing(true);
      setHashProgress(0);
      addLog('info', `Calculating MD5, SHA-1, and SHA-256 checksums for "${file.name}" (${formatBytes(file.size)})…`);

      try {
        const result = await computeFileChecksums(
          file,
          (pct) => setHashProgress(pct),
          ctrl.signal,
        );
        setChecksums(result);
        setHashHistory((prev) => [result, ...prev.slice(0, 19)]);
        addLog(
          'success',
          `Checksums computed in ${result.durationMs} ms · MD5: ${result.md5.slice(0, 12)}… · SHA-256: ${result.sha256.slice(0, 16)}…`,
        );
        showToast('MD5, SHA-1, and SHA-256 checksums calculated.');
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') {
          addLog('warning', `Checksum calculation cancelled for "${file.name}".`);
        } else {
          addLog('error', `Failed to compute checksums: ${String(err)}`);
          showToast('Unable to calculate file checksums.');
        }
      } finally {
        setIsHashing(false);
      }
    },
    [addLog, showToast],
  );

  const handleSelectFile = useCallback(
    async (file: File, forceHash = false) => {
      addLog('info', `Opening image "${file.name}" (${formatBytes(file.size)})…`);
      try {
        const meta = await parseImageFile(file);
        setIso(meta);
        setChecksums(null);
        setExpectedHash('');

        const isWin =
          meta.category === 'windows11' ||
          meta.category === 'windows10' ||
          meta.category === 'windows8';
        const nextScheme = isWin ? 'GPT' : config.partitionScheme;
        const nextTarget = nextScheme === 'GPT' ? 'UEFI_NON_CSM' : 'BIOS_OR_UEFI_CSM';
        const nextFs = isWin
          ? 'NTFS'
          : selectedDevice.sizeBytes > 32 * GB
          ? 'LARGE_FAT32'
          : 'FAT32';

        setConfig((prev) => ({
          ...prev,
          bootSelection: 'iso',
          partitionScheme: nextScheme,
          targetSystem: nextTarget,
          fileSystem: nextFs,
          volumeLabel: sanitizeVolumeLabel(meta.volumeId || 'BOOTABLE', nextFs),
          persistenceGB: meta.supportsPersistence ? Math.min(4, prev.persistenceGB || 4) : 0,
        }));

        addLog(
          'success',
          `Parsed ${meta.format}: Volume="${meta.volumeId}", El Torito=${meta.hasElTorito ? 'yes' : 'no'}, MBR 0x55AA=${meta.hasMbrSignature ? 'yes' : 'no'}.`,
        );

        // Auto-hash smaller files or whenever triggered from Checksums tab
        if (forceHash || (autoHash && file.size <= 1024 * 1024 * 1024)) {
          void runChecksums(file);
        } else {
          showToast('ISO loaded. Click Compute Hashes to verify MD5, SHA-1, and SHA-256.');
        }
      } catch (err) {
        addLog('error', `Could not parse image "${file.name}": ${String(err)}`);
        showToast('Failed to inspect selected image.');
      }
    },
    [addLog, autoHash, config.partitionScheme, runChecksums, selectedDevice.sizeBytes, showToast],
  );

  const handleLoadDownloadProfile = useCallback(
    (profile: IsoMetadata, defaultLabel: string) => {
      setIso(profile);
      setChecksums(null);
      setExpectedHash('');
      const isWin =
        profile.category === 'windows11' ||
        profile.category === 'windows10' ||
        profile.category === 'windows8';
      const nextFs = isWin
        ? 'NTFS'
        : selectedDevice.sizeBytes > 32 * GB
        ? 'LARGE_FAT32'
        : 'FAT32';
      setConfig((prev) => ({
        ...prev,
        bootSelection: 'iso',
        imageOption: 'standard',
        partitionScheme: isWin ? 'GPT' : 'MBR',
        targetSystem: isWin ? 'UEFI_NON_CSM' : 'BIOS_OR_UEFI_CSM',
        fileSystem: nextFs,
        volumeLabel: sanitizeVolumeLabel(defaultLabel, nextFs),
        persistenceGB: profile.supportsPersistence ? 4 : 0,
      }));
      addLog('info', `Loaded ISO profile: ${profile.fileName} (${formatBytes(profile.sizeBytes)}).`);
      showToast(`Loaded profile for ${profile.fileName}.`);
    },
    [addLog, selectedDevice.sizeBytes, showToast],
  );

  const handleApplyPreset = useCallback(
    (preset: 'win11-uefi' | 'ubuntu-persist' | 'freedos-bios' | 'win-to-go') => {
      const { configPatch, isoPreset, label } = getPresetConfig(preset, selectedDevice);
      setIso(isoPreset);
      setChecksums(null);
      setExpectedHash('');
      setConfig((prev) => ({ ...prev, ...configPatch }));
      addLog('info', `Applied preset configuration: ${label}.`);
      showToast(`Applied ${label} preset.`);
    },
    [selectedDevice, addLog, showToast],
  );

  const handleConnectFolder = useCallback(async () => {
    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: string }) => Promise<DirectoryHandleLike>;
    };
    if (!win.showDirectoryPicker) {
      showToast('Folder picker is not supported in this browser. Use Export tab to download files.');
      return;
    }
    try {
      const handle = await win.showDirectoryPicker({ mode: 'readwrite' });
      setConnectedHandle(handle);
      const id = `folder-${Date.now()}`;
      const newDev: TargetDevice = {
        id,
        label: `Folder: ${handle.name}`,
        sizeBytes: 32 * GB,
        interfaceType: 'Mounted Folder',
        isHardDrive: false,
        devicePathUnix: `/media/${handle.name}`,
        devicePathWin: 'USB:\\',
        isConnectedFolder: true,
        folderName: handle.name,
      };
      setDevices((prev) => [newDev, ...prev]);
      updateConfig({ deviceId: id });
      addLog('success', `Connected mounted folder "${handle.name}" for direct XML/script saving.`);
      showToast(`Connected folder "${handle.name}".`);
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        showToast('Could not connect folder.');
      }
    }
  }, [addLog, showToast, updateConfig]);

  const handleSaveToConnectedFolder = useCallback(
    async (filename: string, content: string) => {
      if (!connectedHandle) return;
      try {
        const fileHandle = await connectedHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
        addLog('success', `Saved "${filename}" directly into connected folder "${connectedHandle.name}".`);
        showToast(`Saved ${filename} to ${connectedHandle.name}.`);
      } catch (err) {
        addLog('error', `Failed writing "${filename}": ${String(err)}`);
        showToast('Failed to write file to connected folder.');
      }
    },
    [connectedHandle, addLog, showToast],
  );

  const handleAddCustomDrive = useCallback(
    (sizeGB: number, label: string) => {
      const id = `custom-${Date.now()}`;
      const newDev: TargetDevice = {
        id,
        label: `${label} (${sizeGB} GB)`,
        sizeBytes: sizeGB * GB,
        interfaceType: 'USB 3.2',
        isHardDrive: sizeGB >= 256,
        devicePathUnix: '/dev/sdx',
        devicePathWin: '\\\\.\\PhysicalDrive9',
      };
      setDevices((prev) => [newDev, ...prev]);
      setConfig((prev) => ({
        ...prev,
        deviceId: id,
        listUsbHardDrives: newDev.isHardDrive ? true : prev.listUsbHardDrives,
      }));
      addLog('info', `Added custom drive profile "${newDev.label}".`);
      showToast(`Added ${newDev.label}.`);
    },
    [addLog, showToast],
  );

  const advisories = useMemo(
    () => computeAdvisories(selectedDevice, config, iso),
    [selectedDevice, config, iso],
  );

  // Authentic Rufus START workflow
  const beginFlashSimulation = useCallback(() => {
    setShowConfirmModal(false);
    setIsRunning(true);
    setStatusKind('running');
    setProgress(2);
    setElapsedSec(0);
    setSpeedMBps(0);

    const isWin =
      config.bootSelection === 'iso' &&
      iso &&
      (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');

    const stages: { at: number; text: string; speed: number; log?: string }[] = [];
    if (config.checkBadBlocks) {
      stages.push({
        at: 5,
        text: `Checking device for bad blocks (Pass 1/${config.badBlockPasses})…`,
        speed: 42.3,
        log: `Running ${config.badBlockPasses}-pass bad blocks scan on ${selectedDevice.label}…`,
      });
    }
    stages.push(
      {
        at: config.checkBadBlocks ? 24 : 8,
        text: `Deleting partitions and clearing ${config.partitionScheme} structures…`,
        speed: 0,
        log: `Clearing existing partition table; initializing ${formatPartitionSchemeLabel(config.partitionScheme)} for ${formatTargetSystemLabel(config.targetSystem)}.`,
      },
      {
        at: config.checkBadBlocks ? 36 : 22,
        text: `Formatting (${config.fileSystem})…`,
        speed: 18.5,
        log: `Formatting volume "${config.volumeLabel || 'BOOTABLE'}" as ${config.fileSystem} (cluster size ${config.clusterSizeBytes} bytes, quick=${config.quickFormat}).`,
      },
      {
        at: 48,
        text:
          config.bootSelection === 'iso'
            ? config.writeMode === 'dd'
              ? `Writing DD raw image: ${iso?.fileName || 'image.iso'}…`
              : `Copying ISO files: ${iso?.fileName || 'image.iso'}…`
            : `Installing ${config.bootSelection} boot files…`,
        speed: config.writeMode === 'dd' ? 112.4 : 86.7,
        log:
          config.bootSelection === 'iso'
            ? `Writing ${iso?.fileName || 'image'} using ${config.writeMode.toUpperCase()} mode.`
            : `Applying ${config.bootSelection} bootloader files.`,
      },
    );

    if (config.fileSystem === 'NTFS' && config.targetSystem !== 'BIOS_OR_UEFI_CSM' && config.bootSelection !== 'non-bootable') {
      stages.push({
        at: 78,
        text: 'Installing UEFI:NTFS bootloader partition…',
        speed: 24.0,
        log: 'Created 1 MB FAT16 UEFI:NTFS helper partition at end of drive.',
      });
    }

    if (config.bootSelection === 'iso' && iso?.supportsPersistence && config.persistenceGB > 0) {
      stages.push({
        at: 82,
        text: `Creating ${config.persistenceGB} GB casper-rw persistent partition…`,
        speed: 65.2,
        log: `Provisioned ${config.persistenceGB} GB ext3/ext4 persistent overlay partition.`,
      });
    }

    if (isWin) {
      stages.push({
        at: 88,
        text: 'Applying Windows User Experience (autounattend.xml)…',
        speed: 12.1,
        log: 'Generated and staged autounattend.xml customization rules.',
      });
    }

    stages.push({
      at: 96,
      text: 'Finalizing and syncing buffers…',
      speed: 8.4,
      log: 'Syncing filesystem buffers and verifying boot records.',
    });

    const logged = new Set<number>();
    let currentPct = 2;

    addLog(
      'info',
      `Starting dry-run creation on "${selectedDevice.label}" (${config.partitionScheme} / ${formatTargetSystemLabel(config.targetSystem)} / ${config.fileSystem}).`,
    );

    elapsedTimerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    runTimerRef.current = window.setInterval(() => {
      currentPct += 2.2;
      if (currentPct >= 100) {
        if (runTimerRef.current) window.clearInterval(runTimerRef.current);
        if (elapsedTimerRef.current) window.clearInterval(elapsedTimerRef.current);
        runTimerRef.current = null;
        elapsedTimerRef.current = null;
        setProgress(100);
        setSpeedMBps(0);
        setIsRunning(false);
        setStatusKind('done');
        setStatusText('READY — Dry-run completed successfully');
        addLog('success', 'Operation complete. Use Export tab to download autounattend.xml or CLI flashing scripts.');
        showToast('Dry-run complete. Ready to export scripts.');
        return;
      }

      const activeStage = [...stages].reverse().find((st) => currentPct >= st.at) || stages[0];
      setProgress(currentPct);
      setStatusText(activeStage.text);
      setSpeedMBps(activeStage.speed > 0 ? activeStage.speed + (Math.random() - 0.5) * 14 : 0);

      if (activeStage.log && !logged.has(activeStage.at)) {
        logged.add(activeStage.at);
        addLog('info', activeStage.log);
      }
    }, 180);
  }, [config, iso, selectedDevice, addLog, showToast]);

  const handleStartClick = () => {
    const blockingError = advisories.find((a) => a.severity === 'error');
    if (blockingError) {
      addLog('error', `Cannot start: ${blockingError.title}`);
      showToast(blockingError.title);
      return;
    }
    if (config.bootSelection === 'iso' && !iso) {
      showToast('Please select an ISO/IMG file or choose another boot selection.');
      return;
    }

    const isWin =
      config.bootSelection === 'iso' &&
      iso &&
      (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');
    const isLinux =
      config.bootSelection === 'iso' &&
      iso &&
      iso.category.startsWith('linux-');

    if (isWin) {
      setShowWindowsUxModal('start-flow');
    } else if (isLinux && iso?.hasDualBootHint) {
      setShowIsoHybridModal(true);
    } else {
      setShowConfirmModal(true);
    }
  };

  const handleCancelRun = () => {
    if (runTimerRef.current) window.clearInterval(runTimerRef.current);
    if (elapsedTimerRef.current) window.clearInterval(elapsedTimerRef.current);
    runTimerRef.current = null;
    elapsedTimerRef.current = null;
    setIsRunning(false);
    setSpeedMBps(0);
    setStatusKind('cancelled');
    setStatusText('CANCELLED by user');
    addLog('warning', 'Operation cancelled by user.');
  };

  const handleReset = () => {
    hashAbortRef.current?.abort();
    setConfig({ ...INITIAL_CONFIG, deviceId: devices[0].id });
    setIso(null);
    setChecksums(null);
    setExpectedHash('');
    setProgress(0);
    setElapsedSec(0);
    setSpeedMBps(0);
    setStatusKind('idle');
    setStatusText('READY');
    addLog('info', 'Configuration reset to default values.');
    showToast('Reset to defaults.');
  };

  const handleTriggerChecksumButton = () => {
    if (checksums) {
      setView('checksums');
      return;
    }
    if (iso?.isRealFile && iso.rawFile) {
      void runChecksums(iso.rawFile);
      return;
    }
    setView('checksums');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] dark:bg-[#0E1116] text-[#111827] dark:text-[#E6EDF3]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#13171E]/95 backdrop-blur-xs border-b border-[#E2E5EA] dark:border-[#242B35]">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('creator')}
            className="text-[18px] font-bold tracking-tight text-[#111827] dark:text-[#F0F4F8] whitespace-nowrap shrink-0"
          >
            BootForge
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {(
              [
                { id: 'creator', label: 'Creator' },
                { id: 'checksums', label: 'Checksums' },
                { id: 'export', label: 'Export' },
                { id: 'log', label: 'Log' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative h-14 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  view === item.id
                    ? 'text-[#1D5FD6] dark:text-[#60A5FA]'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F0F4F8]'
                }`}
              >
                {item.label}
                {view === item.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1D5FD6] dark:bg-[#60A5FA]" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action button */}
          <button
            type="button"
            onClick={() => setShowDownloadModal(true)}
            className="hidden sm:inline-flex items-center justify-center h-9 px-4 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white whitespace-nowrap shrink-0 transition-colors"
          >
            Download ISO
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {view === 'creator' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
                  Bootable USB Creator
                </h1>
                <p className="text-[13px] text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
                  Configure MBR/GPT partition schemes, file systems, cluster sizes, verify ISO MD5/SHA-1/SHA-256 checksums, and export ready-to-run scripts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDownloadModal(true)}
                className="sm:hidden h-8 px-3 text-[12px] font-semibold rounded-md bg-[#1D5FD6] text-white whitespace-nowrap"
              >
                Download ISO
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_1fr] items-start gap-6">
              <RufusPanel
                devices={devices}
                selectedDevice={selectedDevice}
                config={config}
                iso={iso}
                checksums={checksums}
                isHashing={isHashing}
                isRunning={isRunning}
                progress={progress}
                statusText={statusText}
                elapsedSec={elapsedSec}
                speedMBps={speedMBps}
                statusKind={statusKind}
                onUpdateConfig={updateConfig}
                onSelectFile={(f) => void handleSelectFile(f, false)}
                onRefreshDevices={() => {
                  addLog('info', `Refreshed device list (${devices.length} entries available).`);
                  showToast('Device list refreshed.');
                }}
                onConnectFolder={() => void handleConnectFolder()}
                onOpenDownload={() => setShowDownloadModal(true)}
                onOpenWindowsUx={() => setShowWindowsUxModal('edit')}
                onTriggerChecksum={handleTriggerChecksumButton}
                onOpenAbout={() => setShowAboutModal(true)}
                onOpenSettings={() => setShowSettingsModal(true)}
                onOpenLog={() => setView('log')}
                onOpenExport={() => setView('export')}
                onStart={handleStartClick}
                onCancel={handleCancelRun}
                onReset={handleReset}
              />

              <InspectorPanel
                device={selectedDevice}
                config={config}
                iso={iso}
                advisories={advisories}
                checksums={checksums}
                isHashing={isHashing}
                hashProgress={hashProgress}
                expectedHash={expectedHash}
                onExpectedHashChange={setExpectedHash}
                onSelectFile={(f) => void handleSelectFile(f, false)}
                onCalculateChecksums={() => {
                  if (iso?.rawFile) void runChecksums(iso.rawFile);
                }}
                onCancelHash={() => hashAbortRef.current?.abort()}
                onApplyPreset={handleApplyPreset}
                onOpenDownload={() => setShowDownloadModal(true)}
              />
            </div>
          </div>
        )}

        {view === 'checksums' && (
          <ChecksumsView
            iso={iso}
            currentChecksums={checksums}
            history={hashHistory}
            isHashing={isHashing}
            hashProgress={hashProgress}
            expectedHash={expectedHash}
            onExpectedHashChange={setExpectedHash}
            onSelectFile={(f, immediate) => void handleSelectFile(f, immediate)}
            onComputeCurrent={() => {
              if (iso?.rawFile) void runChecksums(iso.rawFile);
            }}
            onCancelHash={() => hashAbortRef.current?.abort()}
            onClearHistory={() => {
              setHashHistory([]);
              showToast('Cleared checksum history.');
            }}
          />
        )}

        {view === 'export' && (
          <ExportView
            device={selectedDevice}
            config={config}
            iso={iso}
            hasConnectedFolder={Boolean(connectedHandle)}
            onUpdateWindowsUx={updateWindowsUx}
            onSaveToConnectedFolder={(name, content) => void handleSaveToConnectedFolder(name, content)}
          />
        )}

        {view === 'log' && (
          <LogView
            logs={logs}
            onClear={() => {
              setLogs([]);
              showToast('Execution log cleared.');
            }}
          />
        )}
      </main>

      {/* Modals */}
      {showDownloadModal && (
        <DownloadIsoModal
          onClose={() => setShowDownloadModal(false)}
          onLoadProfile={handleLoadDownloadProfile}
        />
      )}

      {showWindowsUxModal && (
        <WindowsUxModal
          config={config}
          onUpdateWindowsUx={updateWindowsUx}
          onClose={() => setShowWindowsUxModal(null)}
          continueLabel={showWindowsUxModal === 'start-flow' ? 'OK' : 'Save Options'}
          onContinue={
            showWindowsUxModal === 'start-flow'
              ? () => {
                  setShowWindowsUxModal(null);
                  setShowConfirmModal(true);
                }
              : undefined
          }
        />
      )}

      {showIsoHybridModal && (
        <IsoHybridModal
          mode={config.writeMode}
          onChangeMode={(writeMode) => updateConfig({ writeMode })}
          onClose={() => setShowIsoHybridModal(false)}
          onContinue={() => {
            setShowIsoHybridModal(false);
            setShowConfirmModal(true);
          }}
        />
      )}

      {showConfirmModal && (
        <ConfirmFormatModal
          device={selectedDevice}
          config={config}
          checksumVerified={Boolean(checksums)}
          onClose={() => setShowConfirmModal(false)}
          onConfirm={beginFlashSimulation}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
          autoHash={autoHash}
          onToggleAutoHash={() => setAutoHash((v) => !v)}
          onAddCustomDrive={handleAddCustomDrive}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showAboutModal && <AboutModal onClose={() => setShowAboutModal(false)} />}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md bg-[#111827] dark:bg-[#F0F4F8] text-white dark:text-[#111827] text-[12px] font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
