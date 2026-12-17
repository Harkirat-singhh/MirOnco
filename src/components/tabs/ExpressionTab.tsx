import React, { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  ClinicalStratifyBy,
  DifferentialExpressionResult,
  FigureSettings,
  FullAnalysisResult,
} from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { AppColumnDef, DataTable } from '../DataTable';
import { MultiOmicsCard } from '../MultiOmicsCard';
import { PlotlyChart } from '../PlotlyChart';

interface ExpressionTabProps {
  result: FullAnalysisResult;
  onEnableGtex: () => void;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const ExpressionTab: React.FC<ExpressionTabProps> = ({
  result,
  onEnableGtex,
  figureSettings,
  isDark,
}) => {
  const [plotKind, setPlotKind] = useState<'box' | 'violin'>('box');
  const [stratifyBy, setStratifyBy] = useState<ClinicalStratifyBy>('none');
  const [stratCohort, setStratCohort] = useState<string>(result.deResults[0]?.cohort || 'BRCA');

  const palette = CHART_PALETTES[figureSettings.palette];
  const de = result.deResults;
  const fdrThreshold = result.params.fdrCutoff;
  const fcThreshold = result.params.log2FcCutoff;

  const unswitchedLowNormals = de.filter(
    (d) => d.lowNormalFlag && d.normalSource === 'TCGA Matched Normal (-11)'
  );

  const activeStratSamples =
    result.clinicalSamplesByCohort[stratCohort] ||
    result.clinicalSamplesByCohort[de[0]?.cohort || ''] ||
    [];

  const expressionTraces = useMemo(() => {
    const traceType = plotKind === 'violin' ? 'violin' : 'box';

    if (stratifyBy !== 'none' && activeStratSamples.length > 0) {
      const grouped = new Map<string, number[]>();
      for (const s of activeStratSamples) {
        const key =
          stratifyBy === 'stage'
            ? s.stage
            : stratifyBy === 'sex'
              ? s.sex
              : s.subtype;
        const arr = grouped.get(key) || [];
        arr.push(s.expr);
        grouped.set(key, arr);
      }

      const keys = Array.from(grouped.keys()).sort();
      return keys.map((k, idx) => ({
        type: traceType,
        y: grouped.get(k) || [],
        name: `${k} (n=${(grouped.get(k) || []).length})`,
        marker: { color: palette.series[idx % palette.series.length] },
        line: { color: palette.series[idx % palette.series.length], width: 1.5 },
        boxmean: plotKind === 'box' ? true : undefined,
        meanline: plotKind === 'violin' ? { visible: true } : undefined,
      }));
    }

    const topCohorts = de.slice(0, 14);
    const tumorX: string[] = [];
    const tumorY: number[] = [];
    const normalX: string[] = [];
    const normalY: number[] = [];

    for (const row of topCohorts) {
      for (const v of row.tumorValues) {
        tumorX.push(row.cohort);
        tumorY.push(v);
      }
      for (const v of row.normalValues) {
        normalX.push(row.cohort);
        normalY.push(v);
      }
    }

    return [
      {
        type: traceType,
        x: normalX,
        y: normalY,
        name: 'Normal (-11 / GTEx)',
        marker: { color: palette.secondary },
        line: { color: palette.secondary, width: 1.5 },
        boxmean: plotKind === 'box' ? true : undefined,
        meanline: plotKind === 'violin' ? { visible: true } : undefined,
      },
      {
        type: traceType,
        x: tumorX,
        y: tumorY,
        name: 'Primary Tumor (-01)',
        marker: { color: palette.primary },
        line: { color: palette.primary, width: 1.5 },
        boxmean: plotKind === 'box' ? true : undefined,
        meanline: plotKind === 'violin' ? { visible: true } : undefined,
      },
    ];
  }, [de, plotKind, stratifyBy, activeStratSamples, palette]);

  const volcanoTraces = useMemo(() => {
    const up = de.filter((d) => d.significant && d.log2FC > 0);
    const down = de.filter((d) => d.significant && d.log2FC < 0);
    const ns = de.filter((d) => !d.significant);

    const negLog10 = (p: number) => Number((-Math.log10(Math.max(p, 1e-16))).toFixed(3));

    return [
      {
        type: 'scatter',
        mode: 'markers+text',
        name: 'Up-regulated (FDR < cutoff)',
        x: up.map((d) => d.log2FC),
        y: up.map((d) => negLog10(d.fdr)),
        text: up.map((d) => d.cohort),
        textposition: 'top center',
        marker: { color: palette.danger, size: 9 },
        hovertemplate: '%{text}<br>log2FC: %{x:.3f}<br>-log10(FDR): %{y:.2f}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'markers+text',
        name: 'Down-regulated (FDR < cutoff)',
        x: down.map((d) => d.log2FC),
        y: down.map((d) => negLog10(d.fdr)),
        text: down.map((d) => d.cohort),
        textposition: 'top center',
        marker: { color: palette.primary, size: 9 },
        hovertemplate: '%{text}<br>log2FC: %{x:.3f}<br>-log10(FDR): %{y:.2f}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'markers+text',
        name: 'Not Significant',
        x: ns.map((d) => d.log2FC),
        y: ns.map((d) => negLog10(d.fdr)),
        text: ns.map((d) => d.cohort),
        textposition: 'top center',
        marker: { color: '#94A3B8', size: 7 },
        hovertemplate: '%{text}<br>log2FC: %{x:.3f}<br>-log10(FDR): %{y:.2f}<extra></extra>',
      },
    ];
  }, [de, palette]);

  const columns: AppColumnDef<DifferentialExpressionResult>[] = useMemo(
    () => [
      {
        accessorKey: 'cohort',
        header: 'Cohort',
        cell: (info) => (
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {String(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'nTumor',
        header: 'Tumor (-01)',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toLocaleString()}</span>
        ),
      },
      {
        accessorKey: 'nNormal',
        header: 'Normal',
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums ${
              row.original.lowNormalFlag && row.original.normalSource === 'TCGA Matched Normal (-11)'
                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                : ''
            }`}
          >
            {row.original.nNormal.toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: 'normalSource',
        header: 'Normal Reference',
        cell: (info) => <span className="text-slate-600 dark:text-slate-300">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'log2FC',
        header: 'log2FC (95% CI)',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.log2FC >= 0 ? '+' : ''}
            {row.original.log2FC.toFixed(3)}{' '}
            <span className="text-slate-400">
              [{row.original.ci95Low.toFixed(2)}, {row.original.ci95High.toFixed(2)}]
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'wilcoxonP',
        header: 'Wilcoxon P',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toExponential(2)}</span>
        ),
      },
      {
        accessorKey: 'moderatedTP',
        header: 'Mod-t P',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toExponential(2)}</span>
        ),
      },
      {
        accessorKey: 'fdr',
        header: 'BH-FDR',
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums ${
              row.original.fdr < fdrThreshold
                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'text-slate-500'
            }`}
          >
            {row.original.fdr.toExponential(2)}
          </span>
        ),
      },
      {
        accessorKey: 'direction',
        header: 'Status',
        cell: ({ row }) => {
          if (!row.original.significant) {
            return <span className="text-slate-500">NS</span>;
          }
          return row.original.direction === 'Up' ? (
            <span className="font-medium text-rose-600 dark:text-rose-400">▲ Up-regulated</span>
          ) : (
            <span className="font-medium text-blue-600 dark:text-blue-400">▼ Down-regulated</span>
          );
        },
      },
    ],
    [fdrThreshold]
  );

  return (
    <div className="space-y-5">
      {unswitchedLowNormals.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 rounded-lg">
          <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Low Matched Normal Sample Flag (&lt;10 normals):</span>{' '}
              Cohorts{' '}
              <span className="font-mono font-semibold">
                {unswitchedLowNormals.map((c) => `${c.cohort} (n=${c.nNormal})`).join(', ')}
              </span>{' '}
              have insufficient TCGA matched normal tissue for robust rank-sum inference.
            </div>
          </div>
          <button
            type="button"
            onClick={onEnableGtex}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Switch to TCGA + GTEx Reference Normals
          </button>
        </div>
      )}

      {/* Clinical & Subtype Stratification Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Clinical &amp; Molecular Subtype Stratification:
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
            {(
              [
                { id: 'none', label: 'Pan-Cancer (Tumor vs Normal)' },
                { id: 'stage', label: 'Tumor Stage (I–IV)' },
                { id: 'sex', label: 'Sex' },
                { id: 'subtype', label: 'Molecular Subtype' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStratifyBy(opt.id)}
                className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                  stratifyBy === opt.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {stratifyBy !== 'none' && (
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>Cohort:</span>
            <select
              value={stratCohort}
              onChange={(e) => setStratCohort(e.target.value)}
              className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
            >
              {de.map((d) => (
                <option key={d.cohort} value={d.cohort}>
                  {d.cohort}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7">
          <PlotlyChart
            title={
              stratifyBy === 'none'
                ? `${result.geneMeta.symbol} Pan-Cancer Expression (Primary Tumor -01 vs. Normal)`
                : `${result.geneMeta.symbol} Stratified by ${
                    stratifyBy === 'stage'
                      ? 'Tumor Stage'
                      : stratifyBy === 'sex'
                        ? 'Sex'
                        : 'Molecular Subtype'
                  } (${stratCohort})`
            }
            subtitle={
              stratifyBy === 'none'
                ? 'Empirical Bayes moderated t-test & two-sided Wilcoxon rank-sum'
                : `Primary Solid Tumor (-01) clinical subgroup stratification · n = ${activeStratSamples.length}`
            }
            filename={`${result.geneMeta.symbol}_expression_${stratifyBy}`}
            data={expressionTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              boxmode: stratifyBy === 'none' ? 'group' : undefined,
              violinmode: stratifyBy === 'none' ? 'group' : undefined,
              yaxis: { title: `${result.geneMeta.symbol} Expression` },
              xaxis: { title: stratifyBy === 'none' ? 'TCGA Cohort' : 'Clinical Stratum' },
            }}
            rightControls={
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                <button
                  type="button"
                  onClick={() => setPlotKind('box')}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    plotKind === 'box'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                      : 'text-slate-500'
                  }`}
                >
                  Box
                </button>
                <button
                  type="button"
                  onClick={() => setPlotKind('violin')}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    plotKind === 'violin'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                      : 'text-slate-500'
                  }`}
                >
                  Violin
                </button>
              </div>
            }
          />
        </div>

        <div className="xl:col-span-5">
          <PlotlyChart
            title="Pan-Cancer Differential Expression Volcano"
            subtitle={`Cutoffs: |log2FC| ≥ ${fcThreshold.toFixed(2)}, BH-FDR < ${fdrThreshold.toFixed(2)}`}
            filename={`${result.geneMeta.symbol}_volcano`}
            data={volcanoTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: { title: 'log2 Fold Change (Tumor / Normal)' },
              yaxis: { title: '-log10(BH-FDR)' },
              shapes: [
                {
                  type: 'line',
                  x0: fcThreshold,
                  x1: fcThreshold,
                  y0: 0,
                  y1: 16,
                  line: { color: '#64748B', width: 1, dash: 'dash' },
                },
                {
                  type: 'line',
                  x0: -fcThreshold,
                  x1: -fcThreshold,
                  y0: 0,
                  y1: 16,
                  line: { color: '#64748B', width: 1, dash: 'dash' },
                },
                {
                  type: 'line',
                  x0: -4,
                  x1: 4,
                  y0: -Math.log10(fdrThreshold),
                  y1: -Math.log10(fdrThreshold),
                  line: { color: '#64748B', width: 1, dash: 'dash' },
                },
              ],
            }}
          />
        </div>
      </div>

      {/* cBioPortal Multi-Omics Context Card */}
      <MultiOmicsCard
        context={result.multiOmicsContext}
        figureSettings={figureSettings}
        isDark={isDark}
      />

      <DataTable
        title="Differential Expression Statistics Across Selected Cohorts"
        subtitle="Two-sided Wilcoxon rank-sum & empirical Bayes moderated t-test with 95% confidence intervals"
        data={de}
        columns={columns}
        searchPlaceholder="Filter cancer cohort..."
      />
    </div>
  );
};
