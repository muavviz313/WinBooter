import React, { useState } from 'react';
import { Check, Copy, Download, FolderCheck } from 'lucide-react';
import type { IsoMetadata, RufusConfig, TargetDevice, WindowsUxOptions } from '../types/bootforge';
import {
  generateAutounattendXml,
  generateLinuxShellScript,
  generateWindowsDiskpartScript,
  triggerTextDownload,
} from '../lib/scriptGenerator';

interface ExportViewProps {
  device: TargetDevice;
  config: RufusConfig;
  iso: IsoMetadata | null;
  hasConnectedFolder: boolean;
  onUpdateWindowsUx: (patch: Partial<WindowsUxOptions>) => void;
  onSaveToConnectedFolder: (filename: string, content: string) => void;
}

type ExportTab = 'xml' | 'linux' | 'windows';

export const ExportView: React.FC<ExportViewProps> = ({
  device,
  config,
  iso,
  hasConnectedFolder,
  onUpdateWindowsUx,
  onSaveToConnectedFolder,
}) => {
  const [tab, setTab] = useState<ExportTab>('xml');
  const [copied, setCopied] = useState(false);

  const xmlContent = generateAutounattendXml(config);
  const linuxContent = generateLinuxShellScript(device, config, iso);
  const windowsContent = generateWindowsDiskpartScript(device, config, iso);

  const current =
    tab === 'xml'
      ? { content: xmlContent, filename: 'autounattend.xml', mime: 'application/xml;charset=utf-8' }
      : tab === 'linux'
      ? { content: linuxContent, filename: 'bootforge_usb.sh', mime: 'text/x-shellscript;charset=utf-8' }
      : { content: windowsContent, filename: 'bootforge_usb.ps1', mime: 'text/plain;charset=utf-8' };

  const handleCopy = () => {
    navigator.clipboard.writeText(current.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
            Export Scripts & Answer File
          </h1>
          <p className="text-[14px] text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            Download a ready-to-use Windows <span className="font-mono">autounattend.xml</span> answer file or reproducible CLI formatting scripts matching your current options.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] dark:bg-[#1C222B] rounded-md">
          {[
            { id: 'xml' as const, label: 'autounattend.xml' },
            { id: 'linux' as const, label: 'Linux / macOS' },
            { id: 'windows' as const, label: 'Windows PowerShell' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-[12px] font-semibold rounded transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#F0F4F8] shadow-xs'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F0F4F8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-6 ${tab === 'xml' ? 'lg:grid-cols-[340px_1fr]' : 'grid-cols-1'}`}>
        {tab === 'xml' && (
          <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg p-5 space-y-3.5 h-fit">
            <h2 className="text-[14px] font-semibold text-[#111827] dark:text-[#F0F4F8] pb-2 border-b border-[#EAEDF1] dark:border-[#262D38]">
              Windows User Experience
            </h2>
            <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
              <input
                type="checkbox"
                checked={config.windowsUx.bypassHardwareChecks}
                onChange={(e) => onUpdateWindowsUx({ bypassHardwareChecks: e.target.checked })}
                className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
              />
              <span>Remove requirement for 4GB+ RAM, Secure Boot and TPM 2.0</span>
            </label>
            <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
              <input
                type="checkbox"
                checked={config.windowsUx.removeOnlineAccount}
                onChange={(e) => onUpdateWindowsUx({ removeOnlineAccount: e.target.checked })}
                className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
              />
              <span>Remove requirement for an online Microsoft account</span>
            </label>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
                <input
                  type="checkbox"
                  checked={config.windowsUx.createLocalAccount}
                  onChange={(e) => onUpdateWindowsUx({ createLocalAccount: e.target.checked })}
                  className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
                />
                <span>Create a local account with username:</span>
              </label>
              <input
                type="text"
                disabled={!config.windowsUx.createLocalAccount}
                value={config.windowsUx.localUsername}
                onChange={(e) => onUpdateWindowsUx({ localUsername: e.target.value })}
                placeholder="Username"
                className="w-full h-9 px-3 text-[13px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#E6EDF3] disabled:opacity-50"
              />
            </div>
            <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
              <input
                type="checkbox"
                checked={config.windowsUx.setRegionalOptions}
                onChange={(e) => onUpdateWindowsUx({ setRegionalOptions: e.target.checked })}
                className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
              />
              <span>Set regional options to the same values as this user&apos;s</span>
            </label>
            <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
              <input
                type="checkbox"
                checked={config.windowsUx.disableDataCollection}
                onChange={(e) => onUpdateWindowsUx({ disableDataCollection: e.target.checked })}
                className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
              />
              <span>Disable data collection (Skip privacy questions)</span>
            </label>
            <label className="flex items-start gap-2.5 text-[13px] text-[#374151] dark:text-[#C5CDD8]">
              <input
                type="checkbox"
                checked={config.windowsUx.disableBitLocker}
                onChange={(e) => onUpdateWindowsUx({ disableBitLocker: e.target.checked })}
                className="mt-0.5 rounded border-[#9CA3AF] text-[#1D5FD6] focus:ring-[#1D5FD6]"
              />
              <span>Disable BitLocker automatic device encryption</span>
            </label>
          </div>
        )}

        <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg overflow-hidden min-w-0">
          <div className="px-5 py-3 border-b border-[#EAEDF1] dark:border-[#262D38] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FB] dark:bg-[#11151C]">
            <span className="text-[12px] font-mono font-semibold text-[#111827] dark:text-[#E6EDF3]">
              {current.filename}
            </span>
            <div className="flex items-center gap-2">
              {hasConnectedFolder && (
                <button
                  type="button"
                  onClick={() => onSaveToConnectedFolder(current.filename, current.content)}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-md border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
                >
                  <FolderCheck className="w-3.5 h-3.5" />
                  Save to USB Folder
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#ECEFF4] dark:hover:bg-[#212834] transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => triggerTextDownload(current.content, current.filename, current.mime)}
                className="h-8 px-3.5 inline-flex items-center gap-1.5 text-[12px] font-semibold rounded-md bg-[#1D5FD6] hover:bg-[#174FB5] text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>
          <pre className="p-5 text-[12px] leading-relaxed font-mono overflow-x-auto text-[#1F2937] dark:text-[#D1D7E0] bg-white dark:bg-[#0E1116] max-h-[540px]">
            {current.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
