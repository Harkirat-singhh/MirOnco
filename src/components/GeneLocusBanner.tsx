import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { FullAnalysisResult } from '../types/bioinformatics';

interface GeneLocusBannerProps {
  result: FullAnalysisResult;
  isDark: boolean;
  onToggleDark: () => void;
}

export const GeneLocusBanner: React.FC<GeneLocusBannerProps> = ({
  result,
  isDark,
  onToggleDark,
}) => {
  const topRepressors = result.mirnaResults.filter((m) => m.r < -0.2).slice(0, 4);
  const deSummary = result.deResults.slice(0, 13);

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {result.geneMeta.symbol}
            </h1>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {result.geneMeta.ensemblId} · {result.geneMeta.hgncId} · Locus {result.geneMeta.chromosome}
            </span>
            <span className="text-xs font-mono text-teal-700 dark:text-teal-400">
              {result.geneMeta.source}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-0.5">
            {result.geneMeta.fullName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            {result.geneMeta.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {isDark ? 'Lab Light' : 'Obsidian Dark'}
        </button>
      </div>

      {/* Precision SVG Genomic Transcript & Pan-Cancer Directionality Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 items-center">
        <div className="xl:col-span-7">
          <svg
            viewBox="0 0 640 92"
            className="w-full h-auto"
            role="img"
            aria-label={`${result.geneMeta.symbol} transcript and 3'-UTR miRNA binding map`}
          >
            <text x="0" y="12" className="fill-slate-400 text-[9px] font-mono">
              TRANSCRIPT LOCUS ({result.geneMeta.chromosome}) &amp; 3&apos;-UTR REPRESSOR SITES
            </text>
            <line x1="4" y1="36" x2="634" y2="36" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="10" y="28" width="46" height="16" rx="2" className="fill-slate-200 dark:fill-slate-700" />
            <text x="33" y="39" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[8.5px] font-mono">5&apos;UTR</text>

            <rect x="64" y="24" width="184" height="24" rx="2" className="fill-blue-600" />
            <text x="156" y="39" textAnchor="middle" className="fill-white text-[10px] font-mono font-semibold">
              {result.geneMeta.symbol} CDS
            </text>

            <rect x="256" y="27" width="372" height="18" rx="2" className="fill-teal-50 dark:fill-teal-950/60 stroke-teal-600" />
            <text x="282" y="39" textAnchor="middle" className="fill-teal-800 dark:fill-teal-300 text-[8.5px] font-mono">3&apos;-UTR</text>

            {topRepressors.map((mir, idx) => {
              const xPos = 330 + idx * 82;
              const labelY = idx % 2 === 0 ? 64 : 82;
              const stemEndY = labelY - 9;
              return (
                <g key={mir.mirna}>
                  <line x1={xPos} y1="20" x2={xPos} y2="27" stroke="#D97706" strokeWidth="1.5" />
                  <circle cx={xPos} cy="19" r="2.5" fill="#D97706" />
                  <line x1={xPos} y1="45" x2={xPos} y2={stemEndY} stroke="#D97706" strokeWidth="1" strokeDasharray="2 1.5" />
                  <text
                    x={xPos}
                    y={labelY}
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-300 text-[8.5px] font-mono"
                  >
                    {mir.mirna.replace('hsa-', '')} ({mir.r.toFixed(2)})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Pan-Cancer Directionality Micro-Matrix */}
        <div className="xl:col-span-5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Pan-Cancer Tumor vs. Normal log2FC Signature
          </div>
          <div className="flex flex-wrap gap-1.5">
            {deSummary.map((d) => {
              const colorCls = !d.significant
                ? 'border-slate-200 dark:border-slate-700 text-slate-500 bg-slate-50 dark:bg-slate-900'
                : d.direction === 'Up'
                  ? 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40'
                  : 'border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40';
              return (
                <div
                  key={d.cohort}
                  title={`${d.cohort}: log2FC ${d.log2FC.toFixed(2)}, FDR ${d.fdr.toExponential(2)}`}
                  className={`px-2 py-1 rounded border text-[10px] font-mono tabular-nums ${colorCls}`}
                >
                  {d.cohort} {d.log2FC >= 0 ? '+' : ''}
                  {d.log2FC.toFixed(1)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
