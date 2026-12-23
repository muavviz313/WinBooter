import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  HardDriveDownload,
  Info,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  Advisory,
  FileChecksums,
  IsoMetadata,
  RufusConfig,
  TargetDevice,
} from '../types/bootforge';
import {
  buildPartitionMap,
  formatBytes,
  formatPartitionSchemeLabel,
  formatTargetSystemLabel,
} from '../lib/formatRules';
import { detectHashAlgorithm } from '../lib/hashEngine';

interface InspectorPanelProps {
  device: TargetDevice;
  config: RufusConfig;
  iso: IsoMetadata | null;
  advisories: Advisory[];
  checksums: FileChecksums | null;
  isHashing: boolean;
  hashProgress: number;
  expectedHash: string;
  onExpectedHashChange: (val: string) => void;
  onSelectFile: (file: File) => void;
  onCalculateChecksums: () => void;
  onCancelHash: () => void;
  onApplyPreset: (preset: 'win11-uefi' | 'ubuntu-persist' | 'freedos-bios' | 'win-to-go') => void;
  onOpenDownload: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  device,
  config,
  iso,
  advisories,
  checksums,
  isHashing,
  hashProgress,
  expectedHash,
  onExpectedHashChange,
  onSelectFile,
  onCalculateChecksums,
  onCancelHash,
  onApplyPreset,
  onOpenDownload,
}) => {
  const [dragging, setDragging] = useState(false);
  const [copiedAlgo, setCopiedAlgo] = useState<string | null>(null);
  const [activeSegId, setActiveSegId] = useState<string | null>(null);

  const segments = buildPartitionMap(device, config, iso);
  const activeSeg = segments.find((s) => s.id === activeSegId) || segments.find((s) => s.id === 'main-data') || segments[0];

  const handleCopy = (algo: string, value: string) => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedAlgo(algo);
    setTimeout(() => setCopiedAlgo(null), 1500);
  };

  const cleanExpected = expectedHash.trim().toLowerCase().replace(/\s+/g, '');
  const detectedAlgo = detectHashAlgorithm(cleanExpected);
  let matchState: 'none' | 'match' | 'mismatch' | 'invalid' = 'none';
  if (cleanExpected && checksums) {
    if (detectedAlgo === 'unknown') {
      matchState = 'invalid';
    } else if (checksums[detectedAlgo].toLowerCase() === cleanExpected) {
      matchState = 'match';
    } else {
      matchState = 'mismatch';
    }
  }

  return (
    <div className="space-y-5 min-w-0">
      {/* Quick Presets Strip */}
      <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
            Quick Presets
          </h3>
          <button
            type="button"
            onClick={onOpenDownload}
            className="text-[12px] font-medium text-[#1D5FD6] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
          >
            Browse ISO links
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2">
          {[
            { id: 'win11-uefi' as const, title: 'Windows 11', sub: 'GPT · UEFI · NTFS' },
            { id: 'ubuntu-persist' as const, title: 'Ubuntu Live', sub: 'MBR · Persistent' },
            { id: 'freedos-bios' as const, title: 'FreeDOS', sub: 'MBR · FAT32' },
            { id: 'win-to-go' as const, title: 'Windows To Go', sub: 'GPT · Portable' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.id)}
              className="px-3 py-2.5 text-left rounded-md border border-[#E2E6EC] dark:border-[#2A313D] bg-[#F8F9FB] dark:bg-[#11151C] hover:border-[#1D5FD6] dark:hover:border-[#60A5FA] transition-colors min-w-0"
            >
              <div className="text-[12px] font-semibold text-[#111827] dark:text-[#E6EDF3] truncate">
                {preset.title}
              </div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#8B949E] truncate mt-0.5">
                {preset.sub}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live Disk Partition Layout Visualizer */}
      <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
            Target Partition Layout
          </h3>
          <p className="text-[11px] text-[#6B7280] dark:text-[#8B949E] tabular-nums">
            {formatPartitionSchemeLabel(config.partitionScheme)} · {formatTargetSystemLabel(config.targetSystem)} · {formatBytes(device.sizeBytes)}
          </p>
        </div>

        {/* Visual bar */}
        <div className="flex h-12 w-full rounded-md overflow-hidden border border-[#CFD5DF] dark:border-[#2E3643] gap-px bg-[#CFD5DF] dark:bg-[#2E3643]">
          {segments.map((seg) => {
            const isActive = activeSeg?.id === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setActiveSegId(seg.id)}
                style={{ width: `${seg.percent}%` }}
                title={`${seg.label} (${seg.sizeLabel} · ${seg.formatTag})`}
                className={`relative h-full ${seg.colorClass} text-white px-1.5 flex flex-col items-center justify-center overflow-hidden transition-opacity ${
                  isActive ? 'opacity-100 ring-2 ring-inset ring-white/70' : 'opacity-90 hover:opacity-100'
                }`}
              >
                {seg.percent >= 10 && (
                  <>
                    <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                      {seg.label}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums opacity-90 truncate max-w-full">
                      {seg.formatTag}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Active segment detail line */}
        {activeSeg && (
          <div className="mt-3 pt-3 border-t border-[#EAEDF1] dark:border-[#262D38] flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="min-w-0">
              <span className="font-semibold text-[#111827] dark:text-[#E6EDF3]">{activeSeg.label}</span>
              <span className="mx-1.5 text-[#9CA3AF]">·</span>
              <span className="text-[#4B5563] dark:text-[#9CA3AF]">{activeSeg.role}</span>
            </div>
            <div className="font-mono tabular-nums text-[#374151] dark:text-[#C5CDD8] shrink-0">
              {activeSeg.formatTag} · {activeSeg.sizeLabel}
            </div>
          </div>
        )}

        {/* Segment legend */}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[#6B7280] dark:text-[#8B949E]">
          {segments.map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => setActiveSegId(seg.id)}
              className="inline-flex items-center gap-1.5 hover:text-[#111827] dark:hover:text-[#E6EDF3] transition-colors"
            >
              <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${seg.colorClass}`} />
              <span>{seg.label}</span>
              <span className="font-mono tabular-nums">({seg.sizeLabel})</span>
            </button>
          ))}
        </div>
      </div>

      {/* ISO Image Inspector & Inline Checksum Verification */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onSelectFile(f);
        }}
        className={`bg-white dark:bg-[#161B22] border rounded-lg p-5 transition-colors ${
          dragging
            ? 'border-[#1D5FD6] bg-blue-50/40 dark:bg-blue-950/20'
            : 'border-[#DDE1E7] dark:border-[#2A313D]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#EAEDF1] dark:border-[#262D38]">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-[#6B7280] dark:text-[#8B949E]" />
            <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Image Inspector & Checksums
            </h3>
          </div>
          {iso?.isRealFile && iso.rawFile && !isHashing && (
            <button
              type="button"
              onClick={onCalculateChecksums}
              className="text-[12px] font-semibold text-[#1D5FD6] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              {checksums ? 'Recalculate hashes' : 'Calculate MD5 / SHA-1 / SHA-256'}
            </button>
          )}
        </div>

        {!iso ? (
          <div className="py-6 px-4 text-center rounded-md border border-dashed border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#11151C]">
            <Upload className="w-6 h-6 mx-auto text-[#6B7280] dark:text-[#8B949E] mb-2" />
            <p className="text-[13px] font-medium text-[#111827] dark:text-[#E6EDF3]">
              Drop a local .iso or .img file here
            </p>
            <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E] mt-1">
              Reads real ISO 9660 volume headers, El Torito boot flag, and computes MD5, SHA-1, and SHA-256 checksums locally in your browser.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Parsed ISO header table */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
              <div className="flex justify-between gap-2 py-1 border-b border-[#F1F3F6] dark:border-[#222933]">
                <dt className="text-[#6B7280] dark:text-[#8B949E]">Volume ID</dt>
                <dd className="font-mono text-[#111827] dark:text-[#E6EDF3] truncate max-w-[190px]" title={iso.volumeId}>
                  {iso.volumeId}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-[#F1F3F6] dark:border-[#222933]">
                <dt className="text-[#6B7280] dark:text-[#8B949E]">Format</dt>
                <dd className="text-[#111827] dark:text-[#E6EDF3] font-medium">{iso.format}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-[#F1F3F6] dark:border-[#222933]">
                <dt className="text-[#6B7280] dark:text-[#8B949E]">Image size</dt>
                <dd className="font-mono tabular-nums text-[#111827] dark:text-[#E6EDF3]">
                  {formatBytes(iso.sizeBytes)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-[#F1F3F6] dark:border-[#222933]">
                <dt className="text-[#6B7280] dark:text-[#8B949E]">Boot signatures</dt>
                <dd className="text-[#111827] dark:text-[#E6EDF3]">
                  {iso.hasElTorito ? 'El Torito' : 'No El Torito'}
                  {iso.hasMbrSignature ? ' · MBR 0x55AA' : ''}
                </dd>
              </div>
            </dl>

            {/* Real hash calculation area */}
            {!iso.isRealFile ? (
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38] text-[12px] text-[#4B5563] dark:text-[#9CA3AF]">
                <HardDriveDownload className="w-4 h-4 shrink-0 mt-0.5 text-[#6B7280]" />
                <span>
                  This is a preset profile. Click <strong>SELECT</strong> or drop your real downloaded <span className="font-mono">{iso.fileName}</span> file to calculate its exact MD5, SHA-1, and SHA-256 checksums.
                </span>
              </div>
            ) : isHashing ? (
              <div className="p-3.5 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38] space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#111827] dark:text-[#E6EDF3]">
                    Computing MD5, SHA-1, and SHA-256…
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums text-[#374151] dark:text-[#C5CDD8]">
                      {hashProgress}%
                    </span>
                    <button
                      type="button"
                      onClick={onCancelHash}
                      className="text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden bg-[#E2E6EC] dark:bg-[#262D38]">
                  <div
                    className="h-full bg-[#1D5FD6] transition-[width] duration-150"
                    style={{ width: `${hashProgress}%` }}
                  />
                </div>
              </div>
            ) : checksums ? (
              <div className="space-y-2.5">
                {[
                  { key: 'md5', label: 'MD5', value: checksums.md5 },
                  { key: 'sha1', label: 'SHA-1', value: checksums.sha1 },
                  { key: 'sha256', label: 'SHA-256', value: checksums.sha256 },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center gap-2 px-3 py-2 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38]"
                  >
                    <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#8B949E] w-14 shrink-0">
                      {row.label}
                    </span>
                    <code className="text-[11px] font-mono text-[#111827] dark:text-[#E6EDF3] truncate flex-1 select-all">
                      {row.value}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(row.key, row.value)}
                      title={`Copy ${row.label}`}
                      aria-label={`Copy ${row.label} hash`}
                      className="p-1 text-[#6B7280] hover:text-[#111827] dark:hover:text-[#E6EDF3] transition-colors shrink-0"
                    >
                      {copiedAlgo === row.key ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ))}

                {/* Verify against expected checksum */}
                <div className="pt-1">
                  <input
                    type="text"
                    value={expectedHash}
                    onChange={(e) => onExpectedHashChange(e.target.value)}
                    placeholder="Paste official MD5, SHA-1, or SHA-256 hash to verify…"
                    className="w-full h-8 px-3 text-[12px] font-mono rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/30 focus:border-[#1D5FD6]"
                  />
                  {matchState === 'match' && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified: matches computed {detectedAlgo.toUpperCase()} checksum.
                    </p>
                  )}
                  {matchState === 'mismatch' && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-red-700 dark:text-red-400">
                      <XCircle className="w-3.5 h-3.5" />
                      Mismatch: file does not match the provided {detectedAlgo.toUpperCase()} checksum.
                    </p>
                  )}
                  {matchState === 'invalid' && (
                    <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                      Enter a valid 32-char MD5, 40-char SHA-1, or 64-char SHA-256 hex digest.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#F8F9FB] dark:bg-[#11151C] border border-[#E5E8EE] dark:border-[#262D38]">
                <div className="flex items-center gap-2 text-[12px] text-[#374151] dark:text-[#C5CDD8]">
                  <ShieldCheck className="w-4 h-4 text-[#6B7280] shrink-0" />
                  <span>Integrity not yet verified for this file.</span>
                </div>
                <button
                  type="button"
                  onClick={onCalculateChecksums}
                  className="h-7 px-3 text-[11px] font-semibold rounded bg-[#1D5FD6] hover:bg-[#174FB5] text-white whitespace-nowrap transition-colors"
                >
                  Compute Hashes
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compatibility & Pre-flight Advisories */}
      {advisories.length > 0 && (
        <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg p-5">
          <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8] mb-3">
            Configuration Notes
          </h3>
          <ul className="divide-y divide-[#EAEDF1] dark:divide-[#262D38]">
            {advisories.map((adv) => {
              const Icon =
                adv.severity === 'error'
                  ? ShieldAlert
                  : adv.severity === 'warning'
                  ? AlertTriangle
                  : Info;
              const color =
                adv.severity === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : adv.severity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[#1D5FD6] dark:text-[#60A5FA]';
              return (
                <li key={adv.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#111827] dark:text-[#E6EDF3]">
                      {adv.title}
                    </div>
                    <p className="text-[12px] text-[#6B7280] dark:text-[#8B949E] leading-relaxed mt-0.5">
                      {adv.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
