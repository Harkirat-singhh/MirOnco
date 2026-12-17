import React, { useMemo } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { FigureSettings, FullAnalysisResult } from '../../types/bioinformatics';
import { CHART_PALETTES } from '../../utils/palettes';
import { PlotlyChart } from '../PlotlyChart';

interface MlTabProps {
  result: FullAnalysisResult;
  onChangeModel: (model: 'elasticnet' | 'random_forest') => void;
  onChangeTask: (task: 'classification' | 'regression') => void;
  figureSettings: FigureSettings;
  isDark: boolean;
}

export const MlTab: React.FC<MlTabProps> = ({
  result,
  onChangeModel,
  onChangeTask,
  figureSettings,
  isDark,
}) => {
  const palette = CHART_PALETTES[figureSettings.palette];
  const ml = result.mlResult;

  const primaryPlotTraces = useMemo(() => {
    if (ml.taskType === 'classification' && ml.rocCurve) {
      return [
        {
          type: 'scatter',
          mode: 'lines',
          name: `5-Fold Out-of-Fold ROC (AUC = ${ml.rocCurve.auc.toFixed(3)})`,
          x: ml.rocCurve.fpr,
          y: ml.rocCurve.tpr,
          line: { color: palette.primary, width: 2.5 },
          fill: 'tozeroy',
          fillcolor: 'rgba(37, 99, 235, 0.10)',
        },
        {
          type: 'scatter',
          mode: 'lines',
          name: 'Chance Baseline (AUC = 0.50)',
          x: [0, 1],
          y: [0, 1],
          line: { color: palette.neutral, width: 1.5, dash: 'dash' },
        },
      ];
    }

    const pts = ml.scatterPred || [];
    const minVal = Math.min(...pts.map((p) => p.actual), 6);
    const maxVal = Math.max(...pts.map((p) => p.actual), 14);
    return [
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Out-of-Fold Predictions',
        x: pts.map((p) => p.actual),
        y: pts.map((p) => p.predicted),
        marker: { color: palette.secondary, size: 7, opacity: 0.78 },
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Identity (y = x)',
        x: [minVal, maxVal],
        y: [minVal, maxVal],
        line: { color: palette.danger, width: 1.5, dash: 'dash' },
      },
    ];
  }, [ml, palette]);

  const importanceTraces = useMemo(() => {
    const sorted = [...ml.featureImportances].slice(0, 12).reverse();
    return [
      {
        type: 'bar',
        orientation: 'h',
        y: sorted.map((f) => f.feature),
        x: sorted.map((f) => f.importance),
        marker: {
          color: sorted.map((f) =>
            f.direction === 'Negative' ? palette.danger : f.direction === 'Positive' ? palette.primary : palette.secondary
          ),
        },
        hovertemplate: '%{y}<br>Importance: %{x:.4f}<extra></extra>',
      },
    ];
  }, [ml.featureImportances, palette]);

  return (
    <div className="space-y-5">
      {/* Model & Task Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Leakage-Free 5-Fold Cross-Validation ({ml.cohort} Primary Tumors, n = {ml.nSamples})
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {ml.modelName} · Predicting {result.geneMeta.symbol}{' '}
            {ml.taskType === 'classification' ? 'High/Low Expression Subtype' : 'Continuous Expression'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => onChangeModel('elasticnet')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                result.params.mlModel === 'elasticnet'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              LASSO / ElasticNet
            </button>
            <button
              type="button"
              onClick={() => onChangeModel('random_forest')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                result.params.mlModel === 'random_forest'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Random Forest
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => onChangeTask('classification')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                result.params.mlTask === 'classification'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              High/Low Class
            </button>
            <button
              type="button"
              onClick={() => onChangeTask('regression')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                result.params.mlTask === 'regression'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Continuous Regression
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {ml.taskType === 'classification' ? (
          <>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">5-Fold ROC-AUC</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {(ml.metrics.rocAuc ?? 0).toFixed(3)}
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">Sensitivity</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {((ml.metrics.sensitivity ?? 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">Specificity</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {((ml.metrics.specificity ?? 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">F1 Score</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {(ml.metrics.f1 ?? 0).toFixed(3)}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">Out-of-Fold R²</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {(ml.metrics.r2 ?? 0).toFixed(3)}
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">CV RMSE</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {(ml.metrics.rmse ?? 0).toFixed(3)}
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">Input Features</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {ml.nFeatures}
              </div>
            </div>
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
              <div className="text-xs uppercase tracking-wider text-slate-400">CV Folds</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                {ml.cvFolds}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <PlotlyChart
            title={
              ml.taskType === 'classification'
                ? `Out-of-Fold ROC Curve (${ml.modelName})`
                : `Predicted vs. Observed ${result.geneMeta.symbol} Expression`
            }
            subtitle="Evaluated strictly on held-out CV test folds"
            filename={`${result.geneMeta.symbol}_ml_${ml.taskType}`}
            data={primaryPlotTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={
              ml.taskType === 'classification'
                ? {
                    xaxis: { title: 'False Positive Rate (1 - Specificity)', range: [0, 1] },
                    yaxis: { title: 'True Positive Rate (Sensitivity)', range: [0, 1] },
                  }
                : {
                    xaxis: { title: `Observed ${result.geneMeta.symbol} log2(TPM+1)` },
                    yaxis: { title: `Predicted ${result.geneMeta.symbol} log2(TPM+1)` },
                  }
            }
          />
        </div>

        <div className="xl:col-span-6">
          <PlotlyChart
            title="Top Predictive Gene & miRNA Feature Importances"
            subtitle="Directional coefficients (ElasticNet) or split frequency (Random Forest)"
            filename={`${result.geneMeta.symbol}_ml_feature_importance`}
            data={importanceTraces}
            isDark={isDark}
            figureSettings={figureSettings}
            layout={{
              xaxis: { title: ml.modelName.includes('ElasticNet') ? '|Standardized Coefficient|' : 'Mean Split Frequency' },
              margin: { t: 24, r: 20, b: 54, l: 130 },
            }}
          />
        </div>
      </div>

      {/* Leakage Safeguards */}
      <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Data-Leakage Prevention Audit</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {ml.leakageSafeguards.map((item) => (
            <div key={item} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
