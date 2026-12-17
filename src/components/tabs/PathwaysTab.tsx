import React, { useMemo, useState } from 'react';
import { EnrichmentTerm, FigureSettings, FullAnalysisResult } from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { CytoscapeNetwork } from '../CytoscapeNetwork';
import { AppColumnDef, DataTable } from '../DataTable';
import { PlotlyChart } from '../PlotlyChart';

interface PathwaysTabProps {
  result: FullAnalysisResult;
  onUpdateStringThreshold: (val: number) => void;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const PathwaysTab: React.FC<PathwaysTabProps> = ({
  result,
  onUpdateStringThreshold,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'ORA' | 'GSEA'>('ALL');
  const terms = result.enrichmentTerms;

  const oraTerms = useMemo(
    () => terms.filter((t) => t.source !== 'MSigDB_H').slice(0, 10),
    [terms]
  );
  const gseaTerms = useMemo(
    () => terms.filter((t) => t.source === 'MSigDB_H'),
    [terms]
  );

  const oraChartData = useMemo(() => {
    const rev = [...oraTerms].reverse();
    return [
      {
        type: 'bar',
        orientation: 'h',
        y: rev.map((t) => `${t.termName.slice(0, 42)}${t.termName.length > 42 ? '…' : ''}`),
        x: rev.map((t) => Number((-Math.log10(Math.max(t.fdr, 1e-12))).toFixed(2))),
        marker: { color: palette.primary },
        hovertemplate: '%{y}<br>-log10(FDR): %{x:.2f}<extra></extra>',
      },
    ];
  }, [oraTerms, palette]);

  const gseaChartData = useMemo(() => {
    const rev = [...gseaTerms].reverse();
    return [
      {
        type: 'bar',
        orientation: 'h',
        y: rev.map((t) => t.termName.replace(/^Hallmark /, '')),
        x: rev.map((t) => t.nes || 0),
        marker: {
          color: rev.map((t) => ((t.nes || 0) >= 0 ? palette.secondary : palette.danger)),
        },
        hovertemplate: '%{y}<br>NES: %{x:.3f}<extra></extra>',
      },
    ];
  }, [gseaTerms, palette]);

  const filteredTableTerms = useMemo(() => {
    if (sourceFilter === 'ORA') return terms.filter((t) => t.source !== 'MSigDB_H');
    if (sourceFilter === 'GSEA') return terms.filter((t) => t.source === 'MSigDB_H');
    return terms;
  }, [terms, sourceFilter]);

  const columns: AppColumnDef<EnrichmentTerm>[] = useMemo(
    () => [
      {
        accessorKey: 'source',
        header: 'Database',
        cell: (info) => (
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
            {String(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'termId',
        header: 'Term ID',
        cell: (info) => <span className="font-mono text-slate-500">{String(info.getValue())}</span>,
      },
      {
        accessorKey: 'termName',
        header: 'Pathway / Biological Process',
        cell: (info) => (
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {String(info.getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'nes',
        header: 'NES (GSEA)',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.nes !== undefined ? row.original.nes.toFixed(3) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'fdr',
        header: 'BH-FDR',
        cell: (info) => (
          <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
            {Number(info.getValue()).toExponential(2)}
          </span>
        ),
      },
      {
        accessorKey: 'intersectionSize',
        header: 'Overlap / Universe',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.intersectionSize} / {row.original.backgroundSize.toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: 'genes',
        header: 'Leading-Edge Genes',
        cell: ({ row }) => (
          <span className="font-mono text-slate-600 dark:text-slate-300">
            {row.original.genes.slice(0, 5).join(', ')}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <PlotlyChart
            title="Over-Representation Analysis (GO / KEGG / Reactome)"
            subtitle={`Expressed transcriptome background universe (N = ${result.qcAudit.backgroundUniverseSize.toLocaleString()})`}
            filename={`${result.geneMeta.symbol}_ora_enrichment`}
            data={oraChartData}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: { title: '-log10(BH-FDR)' },
              margin: { t: 24, r: 20, b: 54, l: 210 },
            }}
          />
        </div>

        <div className="xl:col-span-6">
          <PlotlyChart
            title="Preranked GSEA (MSigDB Hallmarks)"
            subtitle={`Ranked by signed ${result.params.corrMethod} correlation coefficient r`}
            filename={`${result.geneMeta.symbol}_gsea_hallmarks`}
            data={gseaChartData}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: { title: 'Normalized Enrichment Score (NES)' },
              margin: { t: 24, r: 20, b: 54, l: 195 },
            }}
          />
        </div>
      </div>

      <CytoscapeNetwork
        network={result.ppiNetwork}
        scoreThreshold={result.params.stringScoreThreshold}
        onScoreThresholdChange={onUpdateStringThreshold}
        isDark={isDark}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Filter enrichment tables by methodology:
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
            {(['ALL', 'ORA', 'GSEA'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSourceFilter(f)}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  sourceFilter === f
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {f === 'ALL' ? 'All Terms' : f === 'ORA' ? 'ORA (GO/KEGG/REAC)' : 'Preranked GSEA'}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          title="Functional Enrichment & GSEA Summary"
          subtitle="All p-values adjusted via Benjamini-Hochberg FDR using expressed transcriptome universe"
          data={filteredTableTerms}
          columns={columns}
          searchPlaceholder="Search pathway or gene..."
        />
      </div>
    </div>
  );
};
