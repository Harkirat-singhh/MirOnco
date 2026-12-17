import React, { useMemo, useState } from 'react';
import { computeMultiStratumKaplanMeier } from '../../engine/survival';
import {
  ClinicalStratifyBy,
  FigureSettings,
  FullAnalysisResult,
  SurvivalCohortResult,
} from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { AppColumnDef, DataTable } from '../DataTable';
import { PlotlyChart } from '../PlotlyChart';

interface SurvivalTabProps {
  result: FullAnalysisResult;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const SurvivalTab: React.FC<SurvivalTabProps> = ({
  result,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];
  const survList = result.survivalResults;
  const [selectedCohort, setSelectedCohort] = useState<string>(survList[0]?.cohort || '');
  const [kmStratifyBy, setKmStratifyBy] = useState<ClinicalStratifyBy>('none');

  const activeSurv = useMemo(
    () => survList.find((s) => s.cohort === selectedCohort) || survList[0],
    [survList, selectedCohort]
  );

  const clinicalStrataResult = useMemo(() => {
    if (!activeSurv || kmStratifyBy === 'none') return null;
    const samples = result.clinicalSamplesByCohort[activeSurv.cohort] || [];
    if (samples.length === 0) return null;

    const grouped = new Map<string, typeof samples>();
    for (const s of samples) {
      const key =
        kmStratifyBy === 'stage'
          ? s.stage
          : kmStratifyBy === 'sex'
            ? s.sex
            : s.subtype;
      const arr = grouped.get(key) || [];
      arr.push(s);
      grouped.set(key, arr);
    }

    const strata = Array.from(grouped.keys())
      .sort()
      .map((label) => ({ label, patients: grouped.get(label) || [] }));

    return computeMultiStratumKaplanMeier(strata);
  }, [activeSurv, kmStratifyBy, result.clinicalSamplesByCohort]);

  const forestTraces = useMemo(() => {
    const sorted = [...survList].sort((a, b) => a.coxMultiHr - b.coxMultiHr);
    return [
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Multivariate Cox HR (95% CI)',
        y: sorted.map((s) => s.cohort),
        x: sorted.map((s) => s.coxMultiHr),
        error_x: {
          type: 'data',
          symmetric: false,
          array: sorted.map((s) => Math.max(0, s.coxMultiCiHigh - s.coxMultiHr)),
          arrayminus: sorted.map((s) => Math.max(0, s.coxMultiHr - s.coxMultiCiLow)),
          color: palette.primary,
          thickness: 1.8,
        },
        marker: {
          color: sorted.map((s) => (s.fdr < result.params.fdrCutoff ? palette.danger : palette.primary)),
          size: 8,
        },
        hovertemplate: '%{y}<br>Adj. HR: %{x:.2f}<extra></extra>',
      },
    ];
  }, [survList, result.params.fdrCutoff, palette]);

  const kmTraces = useMemo(() => {
    if (!activeSurv) return [];
    if (clinicalStrataResult) {
      return clinicalStrataResult.curves.map((c, idx) => ({
        type: 'scatter',
        mode: 'lines',
        name: `${c.label} (n=${c.n})`,
        x: c.points.map((p) => p.time),
        y: c.points.map((p) => p.survival),
        line: {
          shape: 'hv',
          color: palette.series[idx % palette.series.length],
          width: 2.2,
        },
      }));
    }

    return [
      {
        type: 'scatter',
        mode: 'lines',
        name: `${activeSurv.highLabel} (n=${activeSurv.highN})`,
        x: activeSurv.kmHigh.map((p) => p.time),
        y: activeSurv.kmHigh.map((p) => p.survival),
        line: { shape: 'hv', color: palette.danger, width: 2.2 },
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: `${activeSurv.lowLabel} (n=${activeSurv.lowN})`,
        x: activeSurv.kmLow.map((p) => p.time),
        y: activeSurv.kmLow.map((p) => p.survival),
        line: { shape: 'hv', color: palette.primary, width: 2.2 },
      },
    ];
  }, [activeSurv, clinicalStrataResult, palette]);

  const timeRocTraces = useMemo(() => {
    if (!activeSurv) return [];
    return [
      ...activeSurv.rocCurves.map((rc, idx) => ({
        type: 'scatter',
        mode: 'lines',
        name: `${rc.horizonYears}-Year AUC = ${rc.auc.toFixed(3)}`,
        x: rc.fpr,
        y: rc.tpr,
        line: { color: palette.series[idx % palette.series.length], width: 2 },
      })),
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Reference (AUC = 0.50)',
        x: [0, 1],
        y: [0, 1],
        line: { color: '#94A3B8', width: 1.2, dash: 'dash' },
      },
    ];
  }, [activeSurv, palette]);

  const columns: AppColumnDef<SurvivalCohortResult>[] = useMemo(
    () => [
      {
        accessorKey: 'cohort',
        header: 'Cohort',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedCohort(row.original.cohort)}
            className="font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {row.original.cohort}
          </button>
        ),
      },
      {
        accessorKey: 'nPatients',
        header: 'Patients (Events)',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.nPatients} ({row.original.events})
          </span>
        ),
      },
      {
        accessorKey: 'hrUni',
        header: 'Uni Cox HR (95% CI)',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.hrUni.toFixed(2)}{' '}
            <span className="text-slate-400">
              [{row.original.hrUniCiLow.toFixed(2)}–{row.original.hrUniCiHigh.toFixed(2)}]
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'coxMultiHr',
        header: 'Multi Cox HR (Age/Sex/Stage)',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums font-medium">
            {row.original.coxMultiHr.toFixed(2)}{' '}
            <span className="text-slate-400">
              [{row.original.coxMultiCiLow.toFixed(2)}–{row.original.coxMultiCiHigh.toFixed(2)}]
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'logRankP',
        header: 'Log-Rank P',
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
        accessorKey: 'phAssumptionP',
        header: 'cox.zph PH Check',
        cell: ({ row }) =>
          row.original.phViolated ? (
            <span className="font-mono text-amber-600 dark:text-amber-400">
              ▲ p={row.original.phAssumptionP.toFixed(3)} (Violated)
            </span>
          ) : (
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              ● p={row.original.phAssumptionP.toFixed(3)} (Valid)
            </span>
          ),
      },
      {
        accessorKey: 'rocAuc3y',
        header: '1y / 3y / 5y AUC',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums">
            {row.original.rocAuc1y.toFixed(2)} / {row.original.rocAuc3y.toFixed(2)} /{' '}
            {row.original.rocAuc5y.toFixed(2)}
          </span>
        ),
      },
    ],
    [result.params.fdrCutoff]
  );

  return (
    <div className="space-y-5">
      {/* Clinical & Subtype Kaplan-Meier Stratification Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Kaplan-Meier Stratification Axis:
        </span>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
          {(
            [
              { id: 'none', label: 'Gene Expression (High vs Low)' },
              { id: 'stage', label: 'Tumor Stage (I–IV)' },
              { id: 'sex', label: 'Sex' },
              { id: 'subtype', label: 'Molecular Subtype' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKmStratifyBy(opt.id)}
              className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                kmStratifyBy === opt.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5">
          <PlotlyChart
            title={`Pan-Cancer Multivariate Cox PH Forest Plot (${result.params.survivalEndpoint})`}
            subtitle="Adjusted for Age, Sex, and Pathologic Stage · Highlighted: BH-FDR < cutoff"
            filename={`${result.geneMeta.symbol}_cox_forest`}
            data={forestTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            height={420}
            layout={{
              xaxis: { title: 'Hazard Ratio (95% CI)', type: 'log' },
              shapes: [
                {
                  type: 'line',
                  x0: 1,
                  x1: 1,
                  y0: -0.5,
                  y1: Math.max(1, survList.length - 0.5),
                  line: { color: '#64748B', width: 1.5, dash: 'dash' },
                },
              ],
            }}
          />
        </div>

        <div className="xl:col-span-7 space-y-4">
          {activeSurv && (
            <>
              <PlotlyChart
                title={`Kaplan-Meier ${activeSurv.endpoint} Curve — ${activeSurv.cohort} (${activeSurv.cancerName})`}
                subtitle={
                  clinicalStrataResult
                    ? `Stratified by ${kmStratifyBy} · Multi-Stratum Log-Rank p = ${clinicalStrataResult.logRankP.toExponential(2)}`
                    : `Log-Rank p = ${activeSurv.logRankP.toExponential(2)} · BH-FDR = ${activeSurv.fdr.toExponential(2)} · Multi-Cox HR = ${activeSurv.coxMultiHr.toFixed(2)}`
                }
                filename={`${result.geneMeta.symbol}_${activeSurv.cohort}_km_${kmStratifyBy}`}
                data={kmTraces}
                isDark={isDark}
                figureSettings={figureSettings}
                height={330}
                layout={{
                  xaxis: { title: 'Time (Months)' },
                  yaxis: { title: `${activeSurv.endpoint} Probability`, range: [0, 1.05] },
                }}
                rightControls={
                  <select
                    value={activeSurv.cohort}
                    onChange={(e) => setSelectedCohort(e.target.value)}
                    className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
                  >
                    {survList.map((s) => (
                      <option key={s.cohort} value={s.cohort}>
                        {s.cohort} (p={s.logRankP.toExponential(1)})
                      </option>
                    ))}
                  </select>
                }
              />

              {/* Clinical Number-at-Risk Table */}
              <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg px-4 py-3 overflow-x-auto">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Number at Risk ({activeSurv.cohort} · {activeSurv.endpoint})
                </div>
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-1 text-left">Stratum</th>
                      {activeSurv.riskTable.map((r) => (
                        <th key={r.timeMonth} className="py-1 text-right">
                          {r.timeMonth} mo
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                        {activeSurv.highLabel}
                      </td>
                      {activeSurv.riskTable.map((r) => (
                        <td key={r.timeMonth} className="py-1.5 text-right">
                          {r.highAtRisk}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-1.5 text-blue-600 dark:text-blue-400 font-semibold">
                        {activeSurv.lowLabel}
                      </td>
                      {activeSurv.riskTable.map((r) => (
                        <td key={r.timeMonth} className="py-1.5 text-right">
                          {r.lowAtRisk}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {activeSurv && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5">
            <PlotlyChart
              title={`Time-Dependent ROC AUC (${activeSurv.cohort})`}
              subtitle={`1-Year (${activeSurv.rocAuc1y.toFixed(3)}) · 3-Year (${activeSurv.rocAuc3y.toFixed(3)}) · 5-Year (${activeSurv.rocAuc5y.toFixed(3)})`}
              filename={`${result.geneMeta.symbol}_${activeSurv.cohort}_time_roc`}
              data={timeRocTraces}
              isDark={isDark}
              figureSettings={figureSettings}
              height={340}
              layout={{
                xaxis: { title: '1 - Specificity (False Positive Rate)', range: [0, 1] },
                yaxis: { title: 'Sensitivity (True Positive Rate)', range: [0, 1] },
              }}
            />
          </div>
          <div className="xl:col-span-7">
            <DataTable
              title="TCGA-CDR Survival & Proportional Hazards Audit"
              subtitle="Click any cohort code to inspect its Kaplan-Meier curve, risk table, and time-dependent ROC"
              data={survList}
              columns={columns}
              searchPlaceholder="Filter cohort..."
            />
          </div>
        </div>
      )}
    </div>
  );
};
