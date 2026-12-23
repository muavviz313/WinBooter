import React, { useState } from 'react';
import { AlertTriangle, Download, ExternalLink, Moon, Sun, X } from 'lucide-react';
import type {
  IsoMetadata,
  RufusConfig,
  TargetDevice,
  WindowsUxOptions,
  WriteMode,
} from '../types/bootforge';
import {
  GB,
  ISO_DOWNLOAD_CATALOG,
  formatBytes,
  formatPartitionSchemeLabel,
  formatTargetSystemLabel,
} from '../lib/formatRules';
import { generateAutounattendXml, triggerTextDownload } from '../lib/scriptGenerator';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={title}
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
    onClick={onClose}
  >
    <div
      className={`w-full ${maxWidthClass} bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg shadow-xl overflow-hidden`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-3.5 border-b border-[#EAEDF1] dark:border-[#262D38] flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#F0F4F8]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="p-1 rounded text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F0F4F8] hover:bg-[#F3F4F6] dark:hover:bg-[#262D38] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

/* ---------- Download ISO Modal (Fido-style) ---------- */
export const DownloadIsoModal: React.FC<{
  onClose: () => void;
  onLoadProfile: (iso: IsoMetadata, defaultLabel: string) => void;
}> = ({ onClose, onLoadProfile }) => {
  const [familyId, setFamilyId] = useState(ISO_DOWNLOAD_CATALOG[0].id);
  const entry = ISO_DOWNLOAD_CATALOG.find((e) => e.id === familyId) || ISO_DOWNLOAD_CATALOG[0];
  const [versionIdx, setVersionIdx] = useState(0);
  const ver = entry.versions[versionIdx] || entry.versions[0];
  const [edition, setEdition] = useState(ver.editions[0]);
  const [arch, setArch] = useState(ver.architectures[0]);
  const [language, setLanguage] = useState(ver.languages[0]);

  const handleFamilyChange = (nextId: string) => {
    setFamilyId(nextId);
    const nextEntry = ISO_DOWNLOAD_CATALOG.find((e) => e.id === nextId)!;
    const nextVer = nextEntry.versions[0];
    setVersionIdx(0);
    setEdition(nextVer.editions[0]);
    setArch(nextVer.architectures[0]);
    setLanguage(nextVer.languages[0]);
  };

  const handleVersionChange = (idx: number) => {
    setVersionIdx(idx);
    const nextVer = entry.versions[idx];
    setEdition(nextVer.editions[0]);
    setArch(nextVer.architectures[0]);
    setLanguage(nextVer.languages[0]);
  };

  const handleUseProfile = () => {
    const fileName = `${entry.family.replace(/\s+/g, '_')}_${ver.version.split(' ')[0]}_${arch}.iso`;
    onLoadProfile(
      {
        fileName,
        sizeBytes: Math.round(ver.approxSizeGB * GB),
        lastModified: Date.now(),
        isRealFile: false,
        format: 'Preset Profile',
        volumeId: ver.defaultLabel,
        systemId: entry.category.startsWith('windows') ? 'UDF / Windows Boot' : 'ISOLINUX / GRUB2 EFI',
        publisherId: `${entry.family} (${edition})`,
        preparerId: `${arch} · ${language}`,
        hasElTorito: true,
        hasMbrSignature: true,
        hasUdfDescriptor: entry.category.startsWith('windows'),
        hasDualBootHint: true,
        category: entry.category,
        supportsPersistence: ver.supportsPersistence,
        hasFileOver4GB: ver.hasFileOver4GB,
        estimatedIsoType: `${entry.family} ${ver.version} (${arch})`,
      },
      ver.defaultLabel,
    );
    onClose();
  };

  const selectClass =
    'w-full h-9 px-3 text-[13px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3]';

  return (
    <ModalShell title="Download ISO Image" onClose={onClose}>
      <div className="p-5 space-y-4">
        <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E]">
          Select an operating system to open its official vendor download page or load its configuration profile directly into BootForge.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1">
              Operating System
            </label>
            <select value={familyId} onChange={(e) => handleFamilyChange(e.target.value)} className={selectClass}>
              {ISO_DOWNLOAD_CATALOG.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.family}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1">
              Release / Version
            </label>
            <select value={versionIdx} onChange={(e) => handleVersionChange(Number(e.target.value))} className={selectClass}>
              {entry.versions.map((v, idx) => (
                <option key={v.version} value={idx}>
                  {v.version}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1">
              Edition
            </label>
            <select value={edition} onChange={(e) => setEdition(e.target.value)} className={selectClass}>
              {ver.editions.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1">
              Architecture
            </label>
            <select value={arch} onChange={(e) => setArch(e.target.value)} className={selectClass}>
              {ver.architectures.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1">
            Language
          </label>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={selectClass}>
            {ver.languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
        <div className="p-3 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38] text-[12px] flex items-center justify-between gap-3">
          <span className="text-[#4B5563] dark:text-[#9CA3AF]">
            Estimated size: <strong className="font-mono tabular-nums text-[#111827] dark:text-[#E6EDF3]">{ver.approxSizeGB} GB</strong>
          </span>
          <a
            href={ver.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#1D5FD6] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
          >
            Official Download Page
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
      <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834]"
        >
          Close
        </button>
        <button
          type="button"
          onClick={handleUseProfile}
          className="h-9 px-4 inline-flex items-center gap-1.5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white"
        >
          <Download className="w-3.5 h-3.5" />
          Load Profile into Creator
        </button>
      </div>
    </ModalShell>
  );
};

/* ---------- Windows User Experience Modal ---------- */
export const WindowsUxModal: React.FC<{
  config: RufusConfig;
  onUpdateWindowsUx: (patch: Partial<WindowsUxOptions>) => void;
  onClose: () => void;
  onContinue?: () => void;
  continueLabel?: string;
}> = ({ config, onUpdateWindowsUx, onClose, onContinue, continueLabel = 'OK' }) => {
  const ux = config.windowsUx;
  return (
    <ModalShell title="Windows User Experience" onClose={onClose}>
      <div className="p-5 space-y-3 text-[13px]">
        <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E] mb-1">
          Select the options you would like to apply to this Windows installation via <span className="font-mono">autounattend.xml</span>:
        </p>
        <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
          <input
            type="checkbox"
            checked={ux.bypassHardwareChecks}
            onChange={(e) => onUpdateWindowsUx({ bypassHardwareChecks: e.target.checked })}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <span>Remove requirement for 4GB+ RAM, Secure Boot and TPM 2.0</span>
        </label>
        <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
          <input
            type="checkbox"
            checked={ux.removeOnlineAccount}
            onChange={(e) => onUpdateWindowsUx({ removeOnlineAccount: e.target.checked })}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <span>Remove requirement for an online Microsoft account</span>
        </label>
        <div className="space-y-1.5">
          <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
            <input
              type="checkbox"
              checked={ux.createLocalAccount}
              onChange={(e) => onUpdateWindowsUx({ createLocalAccount: e.target.checked })}
              className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
            />
            <span>Create a local account with username:</span>
          </label>
          <input
            type="text"
            disabled={!ux.createLocalAccount}
            value={ux.localUsername}
            onChange={(e) => onUpdateWindowsUx({ localUsername: e.target.value })}
            placeholder="User"
            className="w-full h-8 px-3 ml-6 max-w-[260px] text-[13px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3] disabled:opacity-50"
          />
        </div>
        <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
          <input
            type="checkbox"
            checked={ux.setRegionalOptions}
            onChange={(e) => onUpdateWindowsUx({ setRegionalOptions: e.target.checked })}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <span>Set regional options to the same values as this user&apos;s</span>
        </label>
        <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
          <input
            type="checkbox"
            checked={ux.disableDataCollection}
            onChange={(e) => onUpdateWindowsUx({ disableDataCollection: e.target.checked })}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <span>Disable data collection (Skip privacy questions)</span>
        </label>
        <label className="flex items-start gap-2.5 text-[#111827] dark:text-[#E6EDF3]">
          <input
            type="checkbox"
            checked={ux.disableBitLocker}
            onChange={(e) => onUpdateWindowsUx({ disableBitLocker: e.target.checked })}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <span>Disable BitLocker automatic device encryption</span>
        </label>
      </div>
      <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            triggerTextDownload(generateAutounattendXml(config), 'autounattend.xml', 'application/xml;charset=utf-8')
          }
          className="h-9 px-3 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834]"
        >
          Download autounattend.xml
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (onContinue) onContinue();
              else onClose();
            }}
            className="h-9 px-5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white"
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------- ISOHybrid Mode Modal ---------- */
export const IsoHybridModal: React.FC<{
  mode: WriteMode;
  onChangeMode: (mode: WriteMode) => void;
  onClose: () => void;
  onContinue: () => void;
}> = ({ mode, onChangeMode, onClose, onContinue }) => (
  <ModalShell title="ISOHybrid image detected" onClose={onClose}>
    <div className="p-5 space-y-4 text-[13px]">
      <p className="text-[#4B5563] dark:text-[#9CA3AF]">
        The selected image is an ISOHybrid image. It can be written either as a file-level ISO Image or as a raw sector-by-sector DD Image.
      </p>
      <div className="space-y-2.5">
        <label className="flex items-start gap-3 p-3 rounded-md border border-[#DDE1E7] dark:border-[#2A313D] bg-[#F8F9FB] dark:bg-[#11151C] cursor-pointer">
          <input
            type="radio"
            name="writeMode"
            checked={mode === 'iso'}
            onChange={() => onChangeMode('iso')}
            className="mt-1 text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <div>
            <div className="font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Write in ISO Image mode (Recommended)
            </div>
            <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E] mt-0.5">
              Allows browsing files on the USB drive, adding extra data, and configuring a persistent partition for Ubuntu/Debian live systems.
            </p>
          </div>
        </label>
        <label className="flex items-start gap-3 p-3 rounded-md border border-[#DDE1E7] dark:border-[#2A313D] bg-[#F8F9FB] dark:bg-[#11151C] cursor-pointer">
          <input
            type="radio"
            name="writeMode"
            checked={mode === 'dd'}
            onChange={() => onChangeMode('dd')}
            className="mt-1 text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <div>
            <div className="font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Write in DD Image mode
            </div>
            <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E] mt-0.5">
              Copies raw disk blocks byte-for-byte. Use if ISO mode fails to boot on specific firmware.
            </p>
          </div>
        </label>
      </div>
    </div>
    <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex justify-end gap-2">
      <button
        type="button"
        onClick={onClose}
        className="h-9 px-4 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8]"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onContinue}
        className="h-9 px-5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white"
      >
        OK
      </button>
    </div>
  </ModalShell>
);

/* ---------- Destructive Warning Confirmation Modal ---------- */
export const ConfirmFormatModal: React.FC<{
  device: TargetDevice;
  config: RufusConfig;
  checksumVerified: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ device, config, checksumVerified, onClose, onConfirm }) => (
  <ModalShell title="Warning: Confirm Device Format" onClose={onClose}>
    <div className="p-5 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-[13px] text-[#111827] dark:text-[#E6EDF3]">
          <p className="font-semibold">
            ALL DATA on device &apos;{device.label}&apos; [{formatBytes(device.sizeBytes)}] will be destroyed in a real flash operation.
          </p>
          <p className="text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 text-[12px]">
            In the browser, BootForge runs a complete dry-run simulation mirroring every partition, formatting, and bootloader step while keeping your hardware untouched. Use the Export tab to download the exact scripts for physical USB writing.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-[12px] p-3.5 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38]">
        <div>
          <dt className="text-[#6B7280] dark:text-[#8B949E]">Partition scheme</dt>
          <dd className="font-semibold text-[#111827] dark:text-[#E6EDF3]">
            {formatPartitionSchemeLabel(config.partitionScheme)}
          </dd>
        </div>
        <div>
          <dt className="text-[#6B7280] dark:text-[#8B949E]">Target system</dt>
          <dd className="font-semibold text-[#111827] dark:text-[#E6EDF3]">
            {formatTargetSystemLabel(config.targetSystem)}
          </dd>
        </div>
        <div>
          <dt className="text-[#6B7280] dark:text-[#8B949E]">File system</dt>
          <dd className="font-semibold text-[#111827] dark:text-[#E6EDF3]">{config.fileSystem}</dd>
        </div>
        <div>
          <dt className="text-[#6B7280] dark:text-[#8B949E]">Checksum status</dt>
          <dd className="font-semibold text-[#111827] dark:text-[#E6EDF3]">
            {checksumVerified ? 'Calculated' : 'Not computed'}
          </dd>
        </div>
      </dl>
    </div>
    <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex justify-end gap-2">
      <button
        type="button"
        onClick={onClose}
        className="h-9 px-4 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8]"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className="h-9 px-5 text-[12px] font-semibold rounded-md bg-red-600 hover:bg-red-700 text-white"
      >
        OK — Start Simulation
      </button>
    </div>
  </ModalShell>
);

/* ---------- Settings Modal ---------- */
export const SettingsModal: React.FC<{
  darkMode: boolean;
  onToggleDarkMode: () => void;
  autoHash: boolean;
  onToggleAutoHash: () => void;
  onAddCustomDrive: (sizeGB: number, label: string) => void;
  onClose: () => void;
}> = ({ darkMode, onToggleDarkMode, autoHash, onToggleAutoHash, onAddCustomDrive, onClose }) => {
  const [sizeGB, setSizeGB] = useState(64);
  const [driveName, setDriveName] = useState('Custom USB Drive');

  return (
    <ModalShell title="Settings" onClose={onClose}>
      <div className="p-5 space-y-5 text-[13px]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-[#111827] dark:text-[#F0F4F8]">Appearance</div>
            <div className="text-[12px] text-[#6B7280] dark:text-[#8B949E]">
              Switch between light and dark utility themes.
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="h-9 px-3.5 inline-flex items-center gap-2 text-[12px] font-semibold rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#111827] dark:text-[#E6EDF3]"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>

        <label className="flex items-start gap-3 pt-4 border-t border-[#EAEDF1] dark:border-[#262D38]">
          <input
            type="checkbox"
            checked={autoHash}
            onChange={onToggleAutoHash}
            className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
          />
          <div>
            <div className="font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Auto-calculate checksums on ISO select
            </div>
            <div className="text-[12px] text-[#6B7280] dark:text-[#8B949E]">
              Automatically compute MD5, SHA-1, and SHA-256 when a file smaller than 1 GB is chosen.
            </div>
          </div>
        </label>

        <div className="pt-4 border-t border-[#EAEDF1] dark:border-[#262D38] space-y-2.5">
          <div className="font-semibold text-[#111827] dark:text-[#F0F4F8]">
            Add custom drive capacity profile
          </div>
          <div className="grid grid-cols-[1fr_110px_auto] gap-2">
            <input
              type="text"
              value={driveName}
              onChange={(e) => setDriveName(e.target.value)}
              placeholder="Drive label"
              className="h-9 px-3 text-[12px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3]"
            />
            <input
              type="number"
              min={1}
              max={4096}
              value={sizeGB}
              onChange={(e) => setSizeGB(Math.max(1, Number(e.target.value)))}
              className="h-9 px-3 text-[12px] font-mono tabular-nums rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3]"
            />
            <button
              type="button"
              onClick={() => {
                onAddCustomDrive(sizeGB, driveName.trim() || `Custom USB (${sizeGB} GB)`);
                onClose();
              }}
              className="h-9 px-3.5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white whitespace-nowrap"
            >
              Add (GB)
            </button>
          </div>
        </div>
      </div>
      <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white"
        >
          Done
        </button>
      </div>
    </ModalShell>
  );
};

/* ---------- About Modal ---------- */
export const AboutModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell title="About BootForge" onClose={onClose}>
    <div className="p-5 space-y-3 text-[13px] text-[#374151] dark:text-[#C5CDD8] leading-relaxed">
      <p>
        <strong>BootForge</strong> implements the full Rufus workflow directly in the browser: MBR and GPT partition schemes, BIOS/UEFI target pairing, Large FAT32/NTFS/exFAT/UDF/ReFS/ext2–4 rules, dynamic cluster sizes, Windows User Experience options, persistence slider, and bad-block pass options.
      </p>
      <p>
        <strong>Real local capabilities:</strong> When you drop or select a local <span className="font-mono">.iso</span> or <span className="font-mono">.img</span> file, BootForge parses real ISO 9660 / El Torito / MBR headers and calculates real streaming <strong>MD5, SHA-1, and SHA-256</strong> checksums with zero uploads. You can also export a valid <span className="font-mono">autounattend.xml</span> or cross-platform <span className="font-mono">dd</span> / <span className="font-mono">diskpart</span> scripts, and optionally save them to a connected USB folder.
      </p>
      <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E]">
        Because web browsers cannot perform raw block-device formatting directly on USB hardware, pressing <strong>START</strong> runs a safe dry-run simulation displaying every partitioning and flashing stage.
      </p>
    </div>
    <div className="px-5 py-3.5 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38] flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="h-9 px-5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white"
      >
        Close
      </button>
    </div>
  </ModalShell>
);
