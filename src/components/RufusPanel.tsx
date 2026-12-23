import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  HardDrive,
  Info,
  RefreshCw,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Download,
  FileCode2,
} from 'lucide-react';
import type {
  BadBlockPasses,
  BootSelectionId,
  FileChecksums,
  FileSystemType,
  IsoMetadata,
  PartitionScheme,
  RufusConfig,
  TargetDevice,
  TargetSystem,
} from '../types/bootforge';
import {
  BOOT_SELECTION_OPTIONS,
  GB,
  formatBytes,
  formatFileSystemLabel,
  formatTargetSystemLabel,
  getAllowedFileSystems,
  getClusterSizesForFs,
  getVolumeLabelMaxLen,
} from '../lib/formatRules';

interface RufusPanelProps {
  devices: TargetDevice[];
  selectedDevice: TargetDevice;
  config: RufusConfig;
  iso: IsoMetadata | null;
  checksums: FileChecksums | null;
  isHashing: boolean;
  isRunning: boolean;
  progress: number;
  statusText: string;
  elapsedSec: number;
  speedMBps: number;
  statusKind: 'idle' | 'running' | 'done' | 'cancelled' | 'error';
  onUpdateConfig: (patch: Partial<RufusConfig>) => void;
  onSelectFile: (file: File) => void;
  onRefreshDevices: () => void;
  onConnectFolder: () => void;
  onOpenDownload: () => void;
  onOpenWindowsUx: () => void;
  onTriggerChecksum: () => void;
  onOpenAbout: () => void;
  onOpenSettings: () => void;
  onOpenLog: () => void;
  onOpenExport: () => void;
  onStart: () => void;
  onCancel: () => void;
  onReset: () => void;
}

export const RufusPanel: React.FC<RufusPanelProps> = ({
  devices,
  selectedDevice,
  config,
  iso,
  checksums,
  isHashing,
  isRunning,
  progress,
  statusText,
  elapsedSec,
  speedMBps,
  statusKind,
  onUpdateConfig,
  onSelectFile,
  onRefreshDevices,
  onConnectFolder,
  onOpenDownload,
  onOpenWindowsUx,
  onTriggerChecksum,
  onOpenAbout,
  onOpenSettings,
  onOpenLog,
  onOpenExport,
  onStart,
  onCancel,
  onReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAdvancedDrive, setShowAdvancedDrive] = useState(false);
  const [showAdvancedFormat, setShowAdvancedFormat] = useState(false);
  const [selectMenuOpen, setSelectMenuOpen] = useState(false);

  const visibleDevices = config.listUsbHardDrives
    ? devices
    : devices.filter((d) => !d.isHardDrive || d.id === config.deviceId);

  const isWindowsIso =
    config.bootSelection === 'iso' &&
    iso !== null &&
    (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');

  const showPersistence =
    config.bootSelection === 'iso' && iso !== null && iso.supportsPersistence;

  const maxPersistenceGB = iso
    ? Math.max(0, Math.floor((selectedDevice.sizeBytes - iso.sizeBytes) / GB))
    : 0;

  const allowedFs = getAllowedFileSystems(
    selectedDevice.sizeBytes,
    config.bootSelection,
    iso,
    config.imageOption,
  );
  const clusterSizes = getClusterSizesForFs(config.fileSystem, selectedDevice.sizeBytes);
  const maxLabelLen = getVolumeLabelMaxLen(config.fileSystem);

  const targetSystemOptions: TargetSystem[] =
    config.partitionScheme === 'GPT'
      ? ['UEFI_NON_CSM']
      : config.partitionScheme === 'SFD'
      ? ['BIOS_OR_UEFI_CSM']
      : config.oldBiosFixes
      ? ['BIOS_OR_UEFI_CSM', 'BIOS_AND_UEFI']
      : ['BIOS_OR_UEFI_CSM'];

  const handlePartitionSchemeChange = (scheme: PartitionScheme) => {
    const nextTarget: TargetSystem =
      scheme === 'GPT' ? 'UEFI_NON_CSM' : 'BIOS_OR_UEFI_CSM';
    onUpdateConfig({ partitionScheme: scheme, targetSystem: nextTarget });
  };

  const handleBootSelectionChange = (bootSelection: BootSelectionId) => {
    const patch: Partial<RufusConfig> = { bootSelection };
    if (bootSelection === 'freedos' || bootSelection === 'msdos') {
      patch.partitionScheme = 'MBR';
      patch.targetSystem = 'BIOS_OR_UEFI_CSM';
      patch.fileSystem = selectedDevice.sizeBytes > 32 * GB ? 'LARGE_FAT32' : 'FAT32';
      patch.volumeLabel = bootSelection.toUpperCase();
      patch.persistenceGB = 0;
    } else if (bootSelection === 'uefi-ntfs') {
      patch.partitionScheme = 'GPT';
      patch.targetSystem = 'UEFI_NON_CSM';
      patch.fileSystem = 'NTFS';
      patch.volumeLabel = 'UEFI_NTFS';
    } else if (bootSelection === 'non-bootable') {
      patch.persistenceGB = 0;
    }
    onUpdateConfig(patch);
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const controlBase =
    'w-full h-9 px-3 text-[13px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/30 focus:border-[#1D5FD6] disabled:opacity-55 transition-colors';

  const labelBase =
    'block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1.5';

  const progressColor =
    statusKind === 'done'
      ? 'bg-emerald-600'
      : statusKind === 'error'
      ? 'bg-red-600'
      : statusKind === 'cancelled'
      ? 'bg-amber-500'
      : 'bg-[#1D5FD6]';

  return (
    <section
      aria-label="USB Creator Options"
      className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg overflow-hidden"
    >
      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".iso,.img,.gz,.vhd,.vhdx,.dd,.raw,.zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onSelectFile(f);
            e.target.value = '';
          }
        }}
      />

      <div className="p-5 sm:p-6 space-y-6">
        {/* SECTION 1: DRIVE PROPERTIES */}
        <div>
          <div className="flex items-center justify-between pb-2 mb-4 border-b border-[#EAEDF1] dark:border-[#262D38]">
            <h2 className="text-[14px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
              Drive Properties
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E]">
              {formatBytes(selectedDevice.sizeBytes)} · {selectedDevice.interfaceType}
            </span>
          </div>

          <div className="space-y-4">
            {/* Device */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="bf-device" className="text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8]">
                  Device
                </label>
                <span className="text-[11px] text-[#6B7280] dark:text-[#8B949E]">
                  {selectedDevice.isConnectedFolder ? 'Mounted folder connected' : 'Drive capacity profile'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <select
                    id="bf-device"
                    disabled={isRunning}
                    value={config.deviceId}
                    onChange={(e) => onUpdateConfig({ deviceId: e.target.value })}
                    className={`${controlBase} pr-8 font-medium truncate`}
                  >
                    {visibleDevices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} [{formatBytes(d.sizeBytes)}]
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onRefreshDevices}
                  title="Refresh device list"
                  aria-label="Refresh device list"
                  className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onConnectFolder}
                  title="Connect mounted USB folder (optional)"
                  aria-label="Connect mounted USB folder"
                  className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] disabled:opacity-50 transition-colors"
                >
                  <FolderOpen className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Boot selection */}
            <div>
              <label htmlFor="bf-boot-selection" className={labelBase}>
                Boot selection
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="bf-boot-selection"
                  disabled={isRunning}
                  value={config.bootSelection}
                  onChange={(e) => handleBootSelectionChange(e.target.value as BootSelectionId)}
                  className={`${controlBase} flex-1 min-w-0 truncate`}
                >
                  {BOOT_SELECTION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.id === 'iso' && iso ? iso.fileName : opt.label}
                    </option>
                  ))}
                </select>

                {/* Split SELECT / DOWNLOAD button matching Rufus */}
                <div className="relative flex shrink-0">
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 px-3.5 text-[12px] font-semibold tracking-wide rounded-l-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] disabled:opacity-50 whitespace-nowrap transition-colors"
                  >
                    SELECT
                  </button>
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => setSelectMenuOpen((v) => !v)}
                    aria-label="Open image source options"
                    className="h-9 w-7 inline-flex items-center justify-center rounded-r-md border border-l-0 border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] disabled:opacity-50 transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {selectMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setSelectMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-10 z-30 w-44 rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#1C222B] shadow-lg py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectMenuOpen(false);
                            fileInputRef.current?.click();
                          }}
                          className="w-full px-3 py-2 text-left text-[12px] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#F3F4F6] dark:hover:bg-[#272F3C] flex items-center gap-2"
                        >
                          <HardDrive className="w-3.5 h-3.5 text-[#6B7280]" />
                          Select local ISO/IMG
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectMenuOpen(false);
                            onOpenDownload();
                          }}
                          className="w-full px-3 py-2 text-left text-[12px] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#F3F4F6] dark:hover:bg-[#272F3C] flex items-center gap-2"
                        >
                          <Download className="w-3.5 h-3.5 text-[#6B7280]" />
                          Download ISO…
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Checksum icon button */}
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onTriggerChecksum}
                  title={
                    checksums
                      ? 'Checksums calculated — click to view/verify'
                      : 'Compute MD5, SHA-1, SHA-256 checksums'
                  }
                  aria-label="Compute ISO checksums"
                  className={`h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border transition-colors disabled:opacity-50 ${
                    checksums
                      ? 'border-emerald-600/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                      : isHashing
                      ? 'border-[#1D5FD6] bg-blue-50 dark:bg-blue-950/40 text-[#1D5FD6]'
                      : 'border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                </button>
              </div>
              {config.bootSelection === 'iso' && iso && (
                <p className="mt-1.5 text-[11px] text-[#6B7280] dark:text-[#8B949E] truncate">
                  {iso.estimatedIsoType} · <span className="font-mono tabular-nums">{formatBytes(iso.sizeBytes)}</span>
                  {iso.isRealFile ? ' · Local file loaded' : ' · Preset profile'}
                </p>
              )}
            </div>

            {/* Image option (Windows ISOs only) */}
            {isWindowsIso && (
              <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                <div>
                  <label htmlFor="bf-image-option" className={labelBase}>
                    Image option
                  </label>
                  <select
                    id="bf-image-option"
                    disabled={isRunning}
                    value={config.imageOption}
                    onChange={(e) => {
                      const opt = e.target.value as RufusConfig['imageOption'];
                      onUpdateConfig({
                        imageOption: opt,
                        ...(opt === 'windows-to-go' ? { fileSystem: 'NTFS' } : {}),
                      });
                    }}
                    className={controlBase}
                  >
                    <option value="standard">Standard Windows installation</option>
                    <option value="windows-to-go">Windows To Go</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onOpenWindowsUx}
                  className="h-9 px-3 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] whitespace-nowrap transition-colors"
                >
                  Customize Setup
                </button>
              </div>
            )}

            {/* Persistent partition size (Linux live ISOs) */}
            {showPersistence && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="bf-persistence" className="text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8]">
                    Persistent partition size
                  </label>
                  <span className="text-[12px] font-mono tabular-nums font-medium text-[#111827] dark:text-[#E6EDF3]">
                    {config.persistenceGB === 0 ? '0 (No persistence)' : `${config.persistenceGB} GB`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="bf-persistence"
                    type="range"
                    disabled={isRunning || maxPersistenceGB === 0}
                    min={0}
                    max={maxPersistenceGB}
                    step={1}
                    value={Math.min(config.persistenceGB, maxPersistenceGB)}
                    onChange={(e) => onUpdateConfig({ persistenceGB: Number(e.target.value) })}
                    className="forge-slider flex-1"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E] w-14 text-right">
                    max {maxPersistenceGB} GB
                  </span>
                </div>
              </div>
            )}

            {/* Partition scheme & Target system — explicit side-by-side Rufus selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="bf-partition-scheme" className={labelBase}>
                  Partition scheme
                </label>
                <select
                  id="bf-partition-scheme"
                  disabled={isRunning}
                  value={config.partitionScheme}
                  onChange={(e) => handlePartitionSchemeChange(e.target.value as PartitionScheme)}
                  className={controlBase}
                >
                  <option value="MBR">MBR (BIOS / UEFI-CSM)</option>
                  <option value="GPT">GPT (UEFI)</option>
                  {showAdvancedDrive && (config.bootSelection === 'non-bootable' || config.bootSelection === 'freedos') && (
                    <option value="SFD">Super Floppy Disk</option>
                  )}
                </select>
                <div className="mt-1.5 flex items-center gap-1 p-0.5 bg-[#F1F3F6] dark:bg-[#1E242E] rounded-md border border-[#E2E6EC] dark:border-[#2A313D]">
                  {(['MBR', 'GPT'] as const).map((scheme) => (
                    <button
                      key={scheme}
                      type="button"
                      disabled={isRunning}
                      onClick={() => handlePartitionSchemeChange(scheme)}
                      className={`flex-1 h-7 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        config.partitionScheme === scheme
                          ? 'bg-white dark:bg-[#11151C] text-[#1D5FD6] dark:text-[#60A5FA] shadow-xs'
                          : 'text-[#6B7280] dark:text-[#8B949E] hover:text-[#111827] dark:hover:text-[#E6EDF3]'
                      }`}
                    >
                      {scheme}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="bf-target-system" className={labelBase}>
                  Target system
                </label>
                <select
                  id="bf-target-system"
                  disabled={isRunning || targetSystemOptions.length === 1}
                  value={config.targetSystem}
                  onChange={(e) => onUpdateConfig({ targetSystem: e.target.value as TargetSystem })}
                  className={controlBase}
                >
                  {targetSystemOptions.map((ts) => (
                    <option key={ts} value={ts}>
                      {formatTargetSystemLabel(ts)}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-[11px] leading-snug text-[#6B7280] dark:text-[#8B949E]">
                  {config.partitionScheme === 'GPT'
                    ? 'Modern UEFI firmware without CSM.'
                    : config.targetSystem === 'BIOS_AND_UEFI'
                    ? 'Hybrid compatibility for BIOS & UEFI.'
                    : 'Legacy BIOS or UEFI with CSM enabled.'}
                </p>
              </div>
            </div>

            {/* Collapsible: Show advanced drive properties */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvancedDrive((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1D5FD6] dark:text-[#60A5FA] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FD6]/40 rounded"
              >
                {showAdvancedDrive ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                {showAdvancedDrive ? 'Hide advanced drive properties' : 'Show advanced drive properties'}
              </button>

              {showAdvancedDrive && (
                <div className="mt-3 p-3.5 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38] space-y-2.5 text-[12px]">
                  <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8]">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.listUsbHardDrives}
                      onChange={(e) => onUpdateConfig({ listUsbHardDrives: e.target.checked })}
                      className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                    />
                    List USB Hard Drives
                  </label>
                  <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8]">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.oldBiosFixes}
                      onChange={(e) => onUpdateConfig({ oldBiosFixes: e.target.checked })}
                      className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                    />
                    Add fixes for old BIOSes (extra partition, align, etc.)
                  </label>
                  <div className="flex items-center gap-2.5">
                    <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8] flex-1">
                      <input
                        type="checkbox"
                        disabled={isRunning}
                        checked={config.useRufusMbr}
                        onChange={(e) => onUpdateConfig({ useRufusMbr: e.target.checked })}
                        className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                      />
                      Use Rufus MBR with BIOS ID:
                    </label>
                    <select
                      disabled={isRunning || !config.useRufusMbr}
                      value={config.biosId}
                      onChange={(e) => onUpdateConfig({ biosId: e.target.value })}
                      className="h-7 px-2 text-[12px] font-mono rounded border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] disabled:opacity-50"
                    >
                      <option value="0x80">0x80 (Default)</option>
                      <option value="0x81">0x81</option>
                      <option value="0x82">0x82</option>
                      <option value="0x83">0x83</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 2: FORMAT OPTIONS */}
        <div>
          <div className="flex items-center justify-between pb-2 mb-4 border-b border-[#EAEDF1] dark:border-[#262D38]">
            <h2 className="text-[14px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
              Format Options
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E]">
              {config.volumeLabel.length}/{maxLabelLen} chars
            </span>
          </div>

          <div className="space-y-4">
            {/* Volume label */}
            <div>
              <label htmlFor="bf-volume-label" className={labelBase}>
                Volume label
              </label>
              <input
                id="bf-volume-label"
                type="text"
                disabled={isRunning}
                maxLength={maxLabelLen}
                value={config.volumeLabel}
                onChange={(e) => onUpdateConfig({ volumeLabel: e.target.value })}
                placeholder="e.g. BOOTABLE"
                className={`${controlBase} font-mono`}
              />
            </div>

            {/* File system & Cluster size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="bf-filesystem" className={labelBase}>
                  File system
                </label>
                <select
                  id="bf-filesystem"
                  disabled={isRunning}
                  value={config.fileSystem}
                  onChange={(e) => onUpdateConfig({ fileSystem: e.target.value as FileSystemType })}
                  className={controlBase}
                >
                  {allowedFs.map((item) => (
                    <option key={item.fs} value={item.fs}>
                      {formatFileSystemLabel(item.fs, item.isDefault)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bf-cluster-size" className={labelBase}>
                  Cluster size
                </label>
                <select
                  id="bf-cluster-size"
                  disabled={isRunning}
                  value={config.clusterSizeBytes}
                  onChange={(e) => onUpdateConfig({ clusterSizeBytes: Number(e.target.value) })}
                  className={`${controlBase} tabular-nums`}
                >
                  {clusterSizes.map((c) => (
                    <option key={c.bytes} value={c.bytes}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Collapsible: Show advanced format options */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvancedFormat((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1D5FD6] dark:text-[#60A5FA] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FD6]/40 rounded"
              >
                {showAdvancedFormat ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                {showAdvancedFormat ? 'Hide advanced format options' : 'Show advanced format options'}
              </button>

              {showAdvancedFormat && (
                <div className="mt-3 p-3.5 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38] space-y-2.5 text-[12px]">
                  <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8]">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.quickFormat}
                      onChange={(e) => onUpdateConfig({ quickFormat: e.target.checked })}
                      className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                    />
                    Quick format
                  </label>
                  <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8]">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={config.createExtendedLabel}
                      onChange={(e) => onUpdateConfig({ createExtendedLabel: e.target.checked })}
                      className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                    />
                    Create extended label and icon files
                  </label>
                  <div className="flex items-center gap-2.5">
                    <label className="flex items-center gap-2.5 text-[#374151] dark:text-[#C5CDD8] flex-1">
                      <input
                        type="checkbox"
                        disabled={isRunning}
                        checked={config.checkBadBlocks}
                        onChange={(e) => onUpdateConfig({ checkBadBlocks: e.target.checked })}
                        className="rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                      />
                      Check device for bad blocks
                    </label>
                    <select
                      disabled={isRunning || !config.checkBadBlocks}
                      value={config.badBlockPasses}
                      onChange={(e) =>
                        onUpdateConfig({ badBlockPasses: Number(e.target.value) as BadBlockPasses })
                      }
                      className="h-7 px-2 text-[12px] tabular-nums rounded border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] disabled:opacity-50"
                    >
                      <option value={1}>1 pass</option>
                      <option value={2}>2 passes</option>
                      <option value={3}>3 passes</option>
                      <option value={4}>4 passes</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: STATUS */}
        <div>
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#EAEDF1] dark:border-[#262D38]">
            <h2 className="text-[14px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
              Status
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E]">
              {isRunning
                ? `${speedMBps.toFixed(1)} MB/s · ${formatTimer(elapsedSec)}`
                : statusKind === 'done'
                ? `Completed in ${formatTimer(elapsedSec)}`
                : formatTimer(elapsedSec)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Flashing progress"
            className="relative h-8 w-full rounded-md overflow-hidden border border-[#CFD5DF] dark:border-[#2E3643] bg-[#ECEFF4] dark:bg-[#0E1116]"
          >
            <div
              className={`h-full transition-[width] duration-150 ${progressColor}`}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-between px-3 text-[12px] font-semibold">
              <span
                className={
                  progress > 40
                    ? 'text-white drop-shadow-xs truncate pr-2'
                    : 'text-[#111827] dark:text-[#E6EDF3] truncate pr-2'
                }
              >
                {statusText}
              </span>
              {progress > 0 && (
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    progress > 88
                      ? 'text-white'
                      : 'text-[#111827] dark:text-[#E6EDF3]'
                  }`}
                >
                  {Math.round(progress)}%
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: UTILITY TOOLBAR & PRIMARY ACTIONS */}
      <div className="px-5 sm:px-6 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAbout}
            title="About BootForge"
            aria-label="About BootForge"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#D4DAE3] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors"
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Theme"
            aria-label="Settings"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#D4DAE3] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenLog}
            title="Show execution log"
            aria-label="Show execution log"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#D4DAE3] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            title="Export autounattend.xml or CLI script"
            aria-label="Export scripts"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#D4DAE3] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors"
          >
            <FileCode2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAdvancedDrive(true);
              setShowAdvancedFormat(true);
            }}
            title="Expand all advanced options"
            aria-label="Expand all advanced options"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#D4DAE3] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isRunning ? (
            <button
              type="button"
              onClick={onCancel}
              className="h-9 px-5 text-[12px] font-semibold tracking-wide rounded-md bg-red-600 hover:bg-red-700 text-white whitespace-nowrap transition-colors"
            >
              CANCEL
            </button>
          ) : (
            <button
              type="button"
              onClick={onStart}
              className="h-9 px-6 text-[12px] font-semibold tracking-wide rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white whitespace-nowrap transition-colors"
            >
              START
            </button>
          )}
          <button
            type="button"
            disabled={isRunning}
            onClick={onReset}
            className="h-9 px-4 text-[12px] font-semibold tracking-wide rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            RESET
          </button>
        </div>
      </div>
    </section>
  );
};
