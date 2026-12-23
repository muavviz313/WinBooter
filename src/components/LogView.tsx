import React, { useState } from 'react';
import { Check, Copy, Download, Search, Trash2 } from 'lucide-react';
import type { LogEntry, LogLevel } from '../types/bootforge';
import { triggerTextDownload } from '../lib/scriptGenerator';

interface LogViewProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const LogView: React.FC<LogViewProps> = ({ logs, onClear }) => {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<'all' | LogLevel>('all');
  const [copied, setCopied] = useState(false);

  const filtered = logs.filter((entry) => {
    if (level !== 'all' && entry.level !== level) return false;
    if (query.trim() && !entry.message.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const exportText = logs
    .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
    .join('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(exportText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827] dark:text-[#F0F4F8]">
            Execution Log
          </h1>
          <p className="text-[14px] text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            Detailed record of device selections, ISO header parsing, checksum calculations, and formatting steps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#374151] dark:text-[#C5CDD8] hover:bg-[#F3F4F6] dark:hover:bg-[#212834] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Log'}
          </button>
          <button
            type="button"
            onClick={() => triggerTextDownload(exportText, 'bootforge.log')}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-[12px] font-semibold rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] hover:bg-[#F3F4F6] dark:hover:bg-[#212834] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Save .log
          </button>
          <button
            type="button"
            onClick={onClear}
            className="h-9 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#6B7280] hover:text-red-600 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter log entries…"
            className="w-full h-9 pl-9 pr-3 text-[13px] rounded-md border border-[#CFD5DF] dark:border-[#2E3643] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/30 focus:border-[#1D5FD6]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] dark:bg-[#1C222B] rounded-md">
          {(['all', 'info', 'success', 'warning', 'error'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`px-3 py-1 text-[12px] font-medium rounded capitalize transition-colors whitespace-nowrap ${
                level === lvl
                  ? 'bg-white dark:bg-[#11151C] text-[#111827] dark:text-[#F0F4F8] shadow-xs'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F0F4F8]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Log output */}
      <div className="bg-white dark:bg-[#161B22] border border-[#DDE1E7] dark:border-[#2A313D] rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[#6B7280] dark:text-[#8B949E]">
            No log entries match your filter.
          </div>
        ) : (
          <div className="max-h-[540px] overflow-y-auto divide-y divide-[#F1F3F6] dark:divide-[#222933] font-mono text-[12px]">
            {filtered.map((entry) => {
              const lvlClass =
                entry.level === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : entry.level === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : entry.level === 'success'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#6B7280] dark:text-[#8B949E]';
              return (
                <div key={entry.id} className="px-4 py-2 flex items-start gap-3 hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B]">
                  <span className="text-[#6B7280] dark:text-[#8B949E] tabular-nums shrink-0">
                    {entry.timestamp}
                  </span>
                  <span className={`w-16 shrink-0 font-semibold uppercase ${lvlClass}`}>
                    {entry.level}
                  </span>
                  <span className="text-[#111827] dark:text-[#E6EDF3] break-words min-w-0">
                    {entry.message}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
