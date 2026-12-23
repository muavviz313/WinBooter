import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type { FileChecksums, IsoMetadata } from '../types/bootforge';
import { formatBytes } from '../lib/formatRules';
import { detectHashAlgorithm } from '../lib/hashEngine';
import { triggerTextDownload } from '../lib/scriptGenerator';

interface ChecksumsViewProps {
  iso: IsoMetadata | null;
  currentChecksums: FileChecksums | null;
  history: FileChecksums[];
  isHashing: boolean;
  hashProgress: number;
  expectedHash: string;
  onExpectedHashChange: (val: string) => void;
  onSelectFile: (file: File, hashImmediately?: boolean) => void;
  onComputeCurrent: () => void;
  onCancelHash: () => void;
  onClearHistory: () => void;
}

export const ChecksumsView: React.FC<ChecksumsViewProps> = ({
  iso,
  currentChecksums,
  history,
  isHashing,
  hashProgress,
  expectedHash,
  onExpectedHashChange,
  onSelectFile,
  onComputeCurrent,
  onCancelHash,
  onClearHistory,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const cleanExpected = expectedHash.trim().toLowerCase().replace(/\s+/g, '');
  const detectedAlgo = detectHashAlgorithm(cleanExpected);
  let verifyState: 'idle' | 'match' | 'mismatch' | 'invalid' = 'idle';
  if (cleanExpected && currentChecksums) {
    if (detectedAlgo === 'unknown') verifyState = 'invalid';
    else verifyState = currentChecksums[detectedAlgo].toLowerCase() === cleanExpected ? 'match' : 'mismatch';
  }

  const handleExportReport = () => {
    if (!currentChecksums) return;
    const report = [
      `File: ${currentChecksums.fileName}`,
      `Size: ${currentChecksums.sizeBytes} bytes (${formatBytes(currentChecksums.sizeBytes)})`,
      `MD5:    ${currentChecksums.md5}`,
      `SHA-1:  ${currentChecksums.sha1}`,
      `SHA256: ${currentChecksums.sha256}`,
      `Computed in: ${currentChecksums.durationMs} ms`,
    ].join('\n');
    triggerTextDownload(report, `${currentChecksums.fileName}.checksums.txt`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
            ISO Checksum Verifier
          </h1>
          <p className="text-[14px] text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            Calculate real MD5, SHA-1, and SHA-256 digests locally in your browser to confirm image integrity before creating bootable media.
          </p>
        </div>
        {currentChecksums && (
          <button
            type="button"
            onClick={handleExportReport}
            className="h-9 px-4 inline-flex items-center gap-2 text-[12px] font-semibold rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#F3F4F6] dark:hover:bg-[#212834] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Checksums
          </button>
        )}
      </div>

      {/* Drop Zone */}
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
          if (f) onSelectFile(f, true);
        }}
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragging
            ? 'border-[#1D5FD6] bg-blue-50/50 dark:bg-blue-950/20'
            : 'border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              onSelectFile(f, true);
              e.target.value = '';
            }
          }}
        />
        <Upload className="w-8 h-8 mx-auto text-[#6B7280] dark:text-[#8B949E] mb-3" />
        <p className="text-[15px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
          Drop any ISO, IMG, or disk image file here
        </p>
        <p className="text-[13px] text-[#6B7280] dark:text-[#8B949E] mt-1 max-w-md mx-auto">
          Files are processed in 2 MB streaming chunks directly on your machine—nothing is uploaded over the network.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isHashing}
            onClick={() => inputRef.current?.click()}
            className="h-9 px-5 text-[13px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white disabled:opacity-50 transition-colors"
          >
            Choose File to Hash
          </button>
          {iso?.isRealFile && iso.rawFile && !isHashing && (
            <button
              type="button"
              onClick={onComputeCurrent}
              className="h-9 px-4 text-[13px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-[#F8F9FB] dark:bg-[#1E242E] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#ECEFF4] dark:hover:bg-[#272F3C] transition-colors"
            >
              Hash Current ISO ({iso.fileName})
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      {isHashing && (
        <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Calculating MD5, SHA-1, and SHA-256…
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono tabular-nums text-[13px] font-semibold text-[#1D5FD6] dark:text-[#60A5FA]">
                {hashProgress}%
              </span>
              <button
                type="button"
                onClick={onCancelHash}
                className="text-[12px] font-semibold text-red-600 hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
          <div className="h-3 w-full rounded-full overflow-hidden bg-[#ECEFF4] dark:bg-[#0E1116] border border-[#DDE1E7] dark:border-[#2A313D]">
            <div
              className="h-full bg-[#1D5FD6] transition-[width] duration-150"
              style={{ width: `${hashProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Results Card */}
      {currentChecksums && !isHashing && (
        <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAEDF1] dark:border-[#262D38] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[14px] font-semibold text-[#111827] dark:text-[#F0F4F8] truncate">
                {currentChecksums.fileName}
              </span>
            </div>
            <span className="text-[12px] font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E]">
              {formatBytes(currentChecksums.sizeBytes)} · {currentChecksums.durationMs} ms
            </span>
          </div>

          <div className="divide-y divide-[#EAEDF1] dark:divide-[#262D38]">
            {[
              { id: 'cur-md5', label: 'MD5', bits: '128-bit', value: currentChecksums.md5 },
              { id: 'cur-sha1', label: 'SHA-1', bits: '160-bit', value: currentChecksums.sha1 },
              { id: 'cur-sha256', label: 'SHA-256', bits: '256-bit', value: currentChecksums.sha256 },
            ].map((row) => (
              <div key={row.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="w-24 shrink-0">
                  <div className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
                    {row.label}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8B949E] tabular-nums">
                    {row.bits}
                  </div>
                </div>
                <code className="flex-1 text-[13px] font-mono break-all text-[#1F2937] dark:text-[#D1D7E0] select-all bg-[#F8F9FB] dark:bg-[#11151C] px-3 py-2 rounded border border-[#E5E8EE] dark:border-[#262D38]">
                  {row.value}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(row.id, row.value)}
                  className="h-8 px-3 shrink-0 inline-flex items-center justify-center gap-1.5 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#F3F4F6] dark:hover:bg-[#212834] transition-colors"
                >
                  {copiedId === row.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="px-5 py-4 bg-[#F8F9FB] dark:bg-[#11151C] border-t border-[#EAEDF1] dark:border-[#262D38]">
            <label htmlFor="bf-expected-hash" className="block text-[12px] font-medium text-[#374151] dark:text-[#C5CDD8] mb-1.5">
              Verify against expected checksum (auto-detects MD5, SHA-1, or SHA-256)
            </label>
            <input
              id="bf-expected-hash"
              type="text"
              value={expectedHash}
              onChange={(e) => onExpectedHashChange(e.target.value)}
              placeholder="Paste hash string published by Microsoft, Ubuntu, Debian, etc."
              className="w-full h-9 px-3 text-[13px] font-mono rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/30 focus:border-[#1D5FD6]"
            />
            {verifyState === 'match' && (
              <div className="mt-2.5 flex items-center gap-2 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Integrity verified — exact match on {detectedAlgo.toUpperCase()}.
              </div>
            )}
            {verifyState === 'mismatch' && (
              <div className="mt-2.5 flex items-center gap-2 text-[13px] font-semibold text-red-700 dark:text-red-400">
                <XCircle className="w-4 h-4 shrink-0" />
                Checksum mismatch — do not flash this file until re-downloaded and re-verified ({detectedAlgo.toUpperCase()}).
              </div>
            )}
            {verifyState === 'invalid' && (
              <div className="mt-2 text-[12px] text-amber-700 dark:text-amber-400">
                Unrecognized hash length. Provide 32 (MD5), 40 (SHA-1), or 64 (SHA-256) hexadecimal characters.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Session History */}
      {history.length > 0 && (
        <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EAEDF1] dark:border-[#262D38] flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[#111827] dark:text-[#F0F4F8]">
              Recent Verifications
            </h2>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 text-[12px] text-[#6B7280] hover:text-red-600 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear history
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEDF1] dark:border-[#262D38] text-[11px] font-semibold text-[#6B7280] dark:text-[#8B949E]">
                  <th className="py-2.5 px-5">File</th>
                  <th className="py-2.5 px-4 text-right">Size</th>
                  <th className="py-2.5 px-4">SHA-256</th>
                  <th className="py-2.5 px-5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEDF1] dark:divide-[#262D38] text-[12px]">
                {history.map((item, idx) => (
                  <tr key={`${item.computedAt}-${idx}`} className="hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B]">
                    <td className="py-2.5 px-5 font-medium text-[#111827] dark:text-[#E6EDF3] max-w-[220px] truncate">
                      {item.fileName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#4B5563] dark:text-[#9CA3AF] whitespace-nowrap">
                      {formatBytes(item.sizeBytes)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#4B5563] dark:text-[#9CA3AF] max-w-[320px] truncate">
                      {item.sha256}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-[#6B7280] dark:text-[#8B949E] whitespace-nowrap">
                      {new Date(item.computedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
