import React, { useMemo } from 'react';
import { FigureSettings, MultiOmicsContextResult } from '../types/bioinformatics';
import { CHART_PALETTES } from '../utils/palettes';
import { PlotlyChart } from './PlotlyChart';

interface MultiOmicsCardProps {
  context: MultiOmicsContextResult;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const MultiOmicsCard: React.FC<MultiOmicsCardProps> = ({
  context,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];

  const cnvTraces = useMemo(
    () => [
      {
        type: 'box',
        x: context.cnvDistribution.flatMap((d) => Array(d.values.length).fill(d.category)),
        y: context.cnvDistribution.flatMap((d) => d.values),
        marker: { color: palette.primary },
        line: { color: palette.primary, width: 1.5 },
        boxmean: true,
        name: `${context.gene} mRNA by CNV`,
      },
    ],
    [context, palette.primary]
  );

  const mutTotal =
    context.mutationBreakdown.missense +
      context.mutationBreakdown.truncating +
      context.mutationBreakdown.splice +
      context.mutationBreakdown.inframe || 1;

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            cBioPortal Multi-Omics Context — {context.gene} ({context.cohort})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Study: <span className="font-mono">{context.studyId}</span> · Source: {context.source} · Profiled:{' '}
            <span className="font-mono tabular-nums">{context.totalProfiled}</span> samples
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
          CNV vs. mRNA Spearman ρ = <span className="font-semibold">{context.cnvSpearmanR.toFixed(3)}</span> · p ={' '}
          {context.cnvSpearmanP.toExponential(2)}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
        {/* Somatic Mutation Summary */}
        <div className="xl:col-span-4 space-y-3 p-4 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/50 dark:bg-slate-900/30">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">
              Somatic Mutation Frequency
            </div>
            <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
              {context.mutationFrequencyPct.toFixed(1)}%
              <span className="text-xs font-normal text-slate-500 ml-2">
                ({context.mutationCount} / {context.totalProfiled} altered)
              </span>
            </div>
          </div>

          {/* Stacked Mutation Type Bar */}
          <div className="h-2.5 w-full rounded overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            <div
              style={{
                width: `${(context.mutationBreakdown.missense / mutTotal) * 100}%`,
                backgroundColor: palette.primary,
              }}
              title={`Missense: ${context.mutationBreakdown.missense}`}
            />
            <div
              style={{
                width: `${(context.mutationBreakdown.truncating / mutTotal) * 100}%`,
                backgroundColor: palette.danger,
              }}
              title={`Truncating: ${context.mutationBreakdown.truncating}`}
            />
            <div
              style={{
                width: `${(context.mutationBreakdown.splice / mutTotal) * 100}%`,
                backgroundColor: palette.accent,
              }}
              title={`Splice: ${context.mutationBreakdown.splice}`}
            />
            <div
              style={{
                width: `${(context.mutationBreakdown.inframe / mutTotal) * 100}%`,
                backgroundColor: palette.secondary,
              }}
              title={`Inframe: ${context.mutationBreakdown.inframe}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <div>Missense: {context.mutationBreakdown.missense}</div>
            <div>Truncating: {context.mutationBreakdown.truncating}</div>
            <div>Splice: {context.mutationBreakdown.splice}</div>
            <div>Inframe: {context.mutationBreakdown.inframe}</div>
          </div>
        </div>

        {/* CNV vs Expression Boxplot */}
        <div className="xl:col-span-8">
          <PlotlyChart
            title="GISTIC2 Copy-Number Alteration Impact on mRNA Expression"
            subtitle="Deep Deletion (−2) · Shallow Deletion (−1) · Diploid (0) · Gain (+1) · Amplification (+2)"
            filename={`${context.gene}_${context.cohort}_cnv_expression`}
            data={cnvTraces}
            height={270}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              yaxis: { title: `${context.gene} log2(TPM+1)` },
              margin: { t: 18, r: 16, b: 48, l: 54 },
            }}
          />
        </div>
      </div>
    </div>
  );
};
