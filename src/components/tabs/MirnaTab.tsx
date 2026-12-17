import React, { useMemo, useState } from 'react';
import {
  CoexpressionGeneResult,
  FigureSettings,
  FullAnalysisResult,
  MirnaCorrelationResult,
  SampleScope,
} from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { AppColumnDef, DataTable } from '../DataTable';
import { PlotlyChart } from '../PlotlyChart';

interface MirnaTabProps {
  result: FullAnalysisResult;
  onChangeSampleScope: (scope: SampleScope) => void;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const MirnaTab: React.FC<MirnaTabProps> = ({
  result,
  onChangeSampleScope,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];
  const mirnas = result.mirnaResults;
  const coexpr = result.coexpressionResults;
  const [selectedMirnaId, setSelectedMirnaId] = useState<string>(mirnas[0]?.mirna || '');

  const activeMirna = useMemo(
    () => mirnas.find((m) => m.mirna === selectedMirnaId) || mirnas[0],
    [mirnas, selectedMirnaId]
  );

  const correlationBarTraces = useMemo(() => {
    const sorted = [...mirnas].sort((a, b) => a.r - b.r);
    return [
      {
        type: 'bar',
        orientation: 'h',
        y: sorted.map((m) => m.mirna),
        x: sorted.map((m) => m.r),
        marker: {
          color: sorted.map((m) =>
            m.isDirectCandidate ? palette.danger : m.r < 0 ? palette.secondary : palette.primary
          ),
        },
        hovertemplate: '%{y}<br>r = %{x:.3f}<extra></extra>',
      },
    ];
  }, [mirnas, palette]);

  const scatterTraces = useMemo(() => {
    if (!activeMirna) return [];
    const pts = activeMirna.scatterPoints;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const meanX = xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
    const meanY = ys.reduce((a, b) => a + b, 0) / (ys.length || 1);
    let num = 0;
    let den = 0;
    for (let i = 0; i < xs.length; i++) {
      num += (xs[i] - meanX) * (ys[i] - meanY);
      den += (xs[i] - meanX) * (xs[i] - meanX);
    }
    const slope = den > 1e-9 ? num / den : 0;
    const intercept = meanY - slope * meanX;

    return [
      {
        type: 'scatter',
        mode: 'markers',
        name: `${activeMirna.cohort} Samples`,
        x: xs,
        y: ys,
        text: pts.map((p) => p.sampleId),
        marker: {
          color: activeMirna.r < 0 ? palette.secondary : palette.primary,
          size: 7,
          opacity: 0.78,
        },
        hovertemplate: '%{text}<br>miRNA: %{x:.2f}<br>Target: %{y:.2f}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Linear Fit',
        x: [minX, maxX],
        y: [slope * minX + intercept, slope * maxX + intercept],
        line: { color: palette.danger, width: 2, dash: 'dash' },
      },
    ];
  }, [activeMirna, palette]);

  const mirnaColumns: AppColumnDef<MirnaCorrelationResult>[] = useMemo(
    () => [
      {
        accessorKey: 'mirna',
        header: 'Mature miRNA (miRBase)',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedMirnaId(row.original.mirna)}
            className="font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
          >
            {row.original.mirna}
          </button>
        ),
      },
      {
        accessorKey: 'precursorId',
        header: 'Precursor',
        cell: (info) => <span className="font-mono text-slate-500">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'cohort',
        header: 'Cohort',
        cell: (info) => <span className="font-mono">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'r',
        header: `${result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r'}`,
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums font-semibold ${
              row.original.r <= -result.params.rCutoff
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            {row.original.r.toFixed(3)}
          </span>
        ),
      },
      {
        accessorKey: 'fdr',
        header: 'BH-FDR',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toExponential(2)}</span>
        ),
      },
      {
        accessorKey: 'validatedDatabases',
        header: 'Target Databases',
        cell: ({ row }) => (
          <span className="text-slate-600 dark:text-slate-300">
            {row.original.validatedDatabases.join(' · ')}
          </span>
        ),
      },
      {
        accessorKey: 'seedType',
        header: 'Seed Match',
        cell: (info) => <span className="font-mono text-slate-500">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'isDirectCandidate',
        header: 'Axis Classification',
        cell: ({ row }) =>
          row.original.isDirectCandidate ? (
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              ● Validated Repressor
            </span>
          ) : (
            <span className="text-slate-500">Co-varying / Weak</span>
          ),
      },
    ],
    [result.params.corrMethod, result.params.rCutoff]
  );

  const coexprColumns: AppColumnDef<CoexpressionGeneResult>[] = useMemo(
    () => [
      {
        accessorKey: 'gene',
        header: 'Co-expressed Gene',
        cell: (info) => (
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {String(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'cohort',
        header: 'Cohort',
        cell: (info) => <span className="font-mono">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'r',
        header: `${result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r'}`,
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums font-semibold ${
              row.original.r >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {row.original.r >= 0 ? '+' : ''}
            {row.original.r.toFixed(3)}
          </span>
        ),
      },
      {
        accessorKey: 'pValue',
        header: 'P-value',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toExponential(2)}</span>
        ),
      },
      {
        accessorKey: 'fdr',
        header: 'BH-FDR',
        cell: (info) => (
          <span className="font-mono tabular-nums">{Number(info.getValue()).toExponential(2)}</span>
        ),
      },
    ],
    [result.params.corrMethod]
  );

  return (
    <div className="space-y-5">
      {/* Sample Scope Guard against Simpson's Paradox */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Simpson&apos;s Paradox Guard:
          </span>{' '}
          Correlations are computed strictly within a single tissue state rather than pooling Tumor (-01) and Normal (-11).
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
          <button
            type="button"
            onClick={() => onChangeSampleScope('primary_tumor_01')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              result.params.sampleScope === 'primary_tumor_01'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Primary Tumor Only (-01)
          </button>
          <button
            type="button"
            onClick={() => onChangeSampleScope('normal_11')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              result.params.sampleScope === 'normal_11'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Normal Tissue Only (-11)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <PlotlyChart
            title={`miRNA–${result.geneMeta.symbol} Regulatory Screening`}
            subtitle={`Highlighted: FDR < ${result.params.fdrCutoff} & r ≤ -${result.params.rCutoff} (miRTarBase / TargetScan / miRDB)`}
            filename={`${result.geneMeta.symbol}_mirna_correlations`}
            data={correlationBarTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: {
                title: `${result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r'}`,
                range: [-0.8, 0.8],
              },
              yaxis: { automargin: true },
              margin: { t: 24, r: 20, b: 56, l: 120 },
            }}
          />
        </div>

        <div className="xl:col-span-6">
          {activeMirna && (
            <PlotlyChart
              title={`${activeMirna.mirna} vs. ${result.geneMeta.symbol} (${activeMirna.cohort})`}
              subtitle={`${result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r'} = ${activeMirna.r.toFixed(3)} · BH-FDR = ${activeMirna.fdr.toExponential(2)} · n = ${activeMirna.nSamples}`}
              filename={`${activeMirna.mirna}_vs_${result.geneMeta.symbol}`}
              data={scatterTraces}
              isDark={isDark}
              figureSettings={figureSettings}
              layout={{
                xaxis: { title: `${activeMirna.mirna} log2(RPM + 1)` },
                yaxis: { title: `${result.geneMeta.symbol} log2(TPM + 1)` },
              }}
              rightControls={
                <select
                  value={activeMirna.mirna}
                  onChange={(e) => setSelectedMirnaId(e.target.value)}
                  className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
                >
                  {mirnas.map((m) => (
                    <option key={m.mirna} value={m.mirna}>
                      {m.mirna}
                    </option>
                  ))}
                </select>
              }
            />
          )}
        </div>
      </div>

      <DataTable
        title="Candidate Regulatory miRNA–mRNA Pairs"
        subtitle="Click any miRNA identifier to update the sample-level scatter plot above"
        data={mirnas}
        columns={mirnaColumns}
        searchPlaceholder="Search miRNA or database..."
      />

      <DataTable
        title={`Top Co-expressed Transcriptome Partners (${coexpr[0]?.cohort || 'Lead Cohort'})`}
        subtitle="Computed strictly within Primary Solid Tumor (-01) samples"
        data={coexpr}
        columns={coexprColumns}
        searchPlaceholder="Filter gene symbol..."
      />
    </div>
  );
};
