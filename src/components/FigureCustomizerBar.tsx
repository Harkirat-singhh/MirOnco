import React, { useState } from 'react';
import { Check, Link2, Palette, Type } from 'lucide-react';
import { ChartPaletteId, FigureSettings } from '../types/bioinformatics';
import { CHART_PALETTES } from '../utils/palettes';

interface FigureCustomizerBarProps {
  settings: FigureSettings;
  onChange: (next: FigureSettings) => void;
  onCopyPermalink: () => void;
}

export const FigureCustomizerBar: React.FC<FigureCustomizerBarProps> = ({
  settings,
  onChange,
  onCopyPermalink,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyPermalink();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Palette className="w-3.5 h-3.5 text-slate-400" />
          <span>Palette:</span>
          <select
            value={settings.palette}
            onChange={(e) =>
              onChange({ ...settings, palette: e.target.value as ChartPaletteId })
            }
            className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
          >
            {Object.values(CHART_PALETTES).map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Type className="w-3.5 h-3.5 text-slate-400" />
          <span>Chart Font:</span>
          <select
            value={settings.fontSize}
            onChange={(e) =>
              onChange({
                ...settings,
                fontSize: Number(e.target.value) as FigureSettings['fontSize'],
              })
            }
            className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
          >
            <option value={10}>10 pt</option>
            <option value={11.5}>11.5 pt</option>
            <option value={13}>13 pt</option>
            <option value={15}>15 pt</option>
          </select>
        </label>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded transition-colors cursor-pointer whitespace-nowrap"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-600" />
        ) : (
          <Link2 className="w-3.5 h-3.5" />
        )}
        {copied ? 'Permalink Copied' : 'Copy Shareable Link'}
      </button>
    </div>
  );
};
