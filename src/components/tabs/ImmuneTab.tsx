import React, { useMemo, useState } from 'react';
import {
  FigureSettings,
  FullAnalysisResult,
  ImmuneCorrelationResult,
} from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { AppColumnDef, DataTable } from '../DataTable';
import { PlotlyChart } from '../PlotlyChart';

interface ImmuneTabProps {
  result: FullAnalysisResult;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const ImmuneTab: React.FC<ImmuneTabProps> = ({
  result,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];
  const immuneList = result.immuneResults;
  const [selectedMarker, setSelectedMarker] = useState<string>(
    immuneList[0]?.marker || 'CD274 (PD-L1)'
  );

  const activeItem = useMemo(
    () => immuneList.find((i) => i.marker === selectedMarker) || immuneList[0],
    [immuneList, selectedMarker]
  );

  const barTraces = useMemo(() => {
    const sorted = [...immuneList].sort((a, b) => a.r - b.r);
    return [
      {
        type: 'bar',
        orientation: 'h',
        y: sorted.map((m) => m.marker),
        x: sorted.map((m) => m.r),
        marker: {
          color: sorted.map((m) =>
            m.category === 'Immune Checkpoint'
              ? m.r >= 0
                ? palette.primary
                : palette.danger
              : palette.secondary
          ),
        },
        hovertemplate: '%{y}<br>r = %{x:.3f}<extra></extra>',
      },
    ];
  }, [immuneList, palette]);

  const scatterTraces = useMemo(() => {
    if (!activeItem) return [];
    const pts = activeItem.scatterPoints;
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
        name: `${activeItem.cohort} Primary Tumor (-01)`,
        x: xs,
        y: ys,
        text: pts.map((p) => p.sampleId),
        marker: { color: palette.secondary, size: 7, opacity: 0.78 },
        hovertemplate: '%{text}<br>Target: %{x:.2f}<br>Immune Marker: %{y:.2f}<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Linear Trend',
        x: [minX, maxX],
        y: [slope * minX + intercept, slope * maxX + intercept],
        line: { color: palette.danger, width: 2, dash: 'dash' },
      },
    ];
  }, [activeItem, palette]);

  const columns: AppColumnDef<ImmuneCorrelationResult>[] = useMemo(
    () => [
      {
        accessorKey: 'marker',
        header: 'Checkpoint / Signature',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedMarker(row.original.marker)}
            className="font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
          >
            {row.original.marker}
          </button>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Class',
        cell: (info) => <span className="text-slate-600 dark:text-slate-300">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'cohort',
        header: 'Cohort',
        cell: (info) => <span className="font-mono">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'r',
        header: result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r',
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums font-semibold ${
              row.original.r >= 0
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-rose-600 dark:text-rose-400'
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
        cell: ({ row }) => (
          <span
            className={`font-mono tabular-nums ${
              row.original.fdr < result.params.fdrCutoff
                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'text-slate-500'
            }`}
          >
            {row.original.fdr.toExponential(2)}
          </span>
        ),
      },
      {
        accessorKey: 'biologicalRole',
        header: 'Immunological Role',
        cell: (info) => <span className="text-slate-500 dark:text-slate-400">{String(info.getValue())}</span>,
      },
    ],
    [result.params.corrMethod, result.params.fdrCutoff]
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <PlotlyChart
            title={`Immune Checkpoint & Infiltration Correlations (${result.geneMeta.symbol})`}
            subtitle={`Primary Tumor (-01) ${result.params.corrMethod} correlation with BH-FDR adjustment`}
            filename={`${result.geneMeta.symbol}_immune_checkpoints`}
            data={barTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: { title: result.params.corrMethod === 'spearman' ? 'Spearman ρ' : 'Pearson r', range: [-0.85, 0.85] },
              margin: { t: 24, r: 20, b: 54, l: 175 },
            }}
          />
        </div>

        <div className="xl:col-span-6">
          {activeItem && (
            <PlotlyChart
              title={`${result.geneMeta.symbol} vs. ${activeItem.marker} (${activeItem.cohort})`}
              subtitle={`r = ${activeItem.r.toFixed(3)} · BH-FDR = ${activeItem.fdr.toExponential(2)} · n = ${activeItem.nSamples}`}
              filename={`${result.geneMeta.symbol}_vs_${activeItem.marker.replace(/\s+/g, '_')}`}
              data={scatterTraces}
              isDark={isDark}
              figureSettings={figureSettings}
              layout={{
                xaxis: { title: `${result.geneMeta.symbol} Expression` },
                yaxis: { title: `${activeItem.marker} Score` },
              }}
              rightControls={
                <select
                  value={activeItem.marker}
                  onChange={(e) => setSelectedMarker(e.target.value)}
                  className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
                >
                  {immuneList.map((m) => (
                    <option key={m.marker} value={m.marker}>
                      {m.marker}
                    </option>
                  ))}
                </select>
              }
            />
          )}
        </div>
      </div>

      <DataTable
        title="Immune Checkpoints (CD274, CTLA4, PDCD1, CD276, TIGIT, LAG3) & TME Signatures"
        subtitle="Click any checkpoint or signature name to inspect its sample-level scatter distribution"
        data={immuneList}
        columns={columns}
        searchPlaceholder="Filter checkpoint or signature..."
      />
    </div>
  );
};
