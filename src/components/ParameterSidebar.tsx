import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, Upload } from 'lucide-react';
import { CANCER_PRESETS, TCGA_CANCERS } from '../data/tcgaCatalog';
import { SAMPLE_CUSTOM_CSV } from '../engine/customParser';
import {
  AnalysisParams,
  CorrelationMethod,
  DatasetSourceId,
  StratificationMethod,
  SurvivalEndpoint,
} from '../types/bioinformatics';

interface ParameterSidebarProps {
  selectedSources: DatasetSourceId[];
  onToggleSource: (source: DatasetSourceId) => void;
  selectedCancers: string[];
  onSelectCancers: (codes: string[]) => void;
  params: AnalysisParams;
  onUpdateParams: (patch: Partial<AnalysisParams>) => void;
  onUploadCsvText: (text: string, filename: string) => void;
  customFileSummary: string | null;
  backendUrl: string;
  onBackendUrlChange: (url: string) => void;
}

const SOURCE_OPTIONS: { id: DatasetSourceId; label: string; detail: string }[] = [
  { id: 'tcga_pancancer', label: 'TCGA Pan-Cancer', detail: '33 tumor cohorts (UCSC Xena / GDC)' },
  { id: 'tcga_gtex', label: 'TCGA + GTEx Normal Reference', detail: 'Toil recompute for low-normal cancers' },
  { id: 'cbioportal', label: 'cBioPortal Cohorts', detail: 'METABRIC, MSK-IMPACT, CPTAC, ICGC' },
  { id: 'custom_upload', label: 'Custom User Upload', detail: 'Local CSV/TSV expression + clinical matrix' },
];

export const ParameterSidebar: React.FC<ParameterSidebarProps> = ({
  selectedSources,
  onToggleSource,
  selectedCancers,
  onSelectCancers,
  params,
  onUpdateParams,
  onUploadCsvText,
  customFileSummary,
  backendUrl,
  onBackendUrlChange,
}) => {
  const [showCancerGrid, setShowCancerGrid] = useState(false);
  const [showAdvancedApi, setShowAdvancedApi] = useState(false);

  const toggleCancer = (code: string) => {
    if (selectedCancers.includes(code)) {
      if (selectedCancers.length > 1) {
        onSelectCancers(selectedCancers.filter((c) => c !== code));
      }
    } else {
      onSelectCancers([...selectedCancers, code]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCsvText(reader.result, file.name);
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CUSTOM_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'oncoaxis_custom_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="w-full lg:w-[330px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] p-4 space-y-6">
      {/* 1. Dataset Sources */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          01. Dataset Sources
        </h3>
        <div className="space-y-2">
          {SOURCE_OPTIONS.map((src) => {
            const checked = selectedSources.includes(src.id);
            return (
              <label
                key={src.id}
                className="flex items-start gap-2.5 p-2 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/60 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleSource(src.id)}
                  className="mt-0.5 accent-blue-600"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    {src.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {src.detail}
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {selectedSources.includes('custom_upload') && (
          <div className="mt-2.5 p-3 border border-dashed border-slate-300 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <label className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload CSV / TSV Matrix</span>
              <input type="file" accept=".csv,.tsv,.txt" onChange={handleFileChange} className="hidden" />
            </label>
            <button
              type="button"
              onClick={downloadTemplate}
              className="w-full flex items-center justify-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Download TCGA-formatted CSV template
            </button>
            {customFileSummary && (
              <p className="text-[11px] font-mono text-teal-700 dark:text-teal-400">
                {customFileSummary}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 2. Cancer Types & Presets */}
      <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            02. Cancer Cohorts ({selectedCancers.length})
          </h3>
          <button
            type="button"
            onClick={() => setShowCancerGrid(!showCancerGrid)}
            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {showCancerGrid ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            {showCancerGrid ? 'Hide Grid' : 'Edit Individual'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {CANCER_PRESETS.map((preset) => {
            const isActive =
              preset.codes.length === selectedCancers.length &&
              preset.codes.every((c) => selectedCancers.includes(c));
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCancers(preset.codes)}
                className={`text-left px-2.5 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-800 dark:text-blue-200 font-medium'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {showCancerGrid && (
          <div className="mt-3 grid grid-cols-3 gap-1.5 max-h-56 overflow-y-auto p-1 border border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-slate-900/40">
            {TCGA_CANCERS.map((c) => {
              const active = selectedCancers.includes(c.code);
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => toggleCancer(c.code)}
                  title={`${c.name} (Tumor: ${c.tcgaTumorCount}, Normal: ${c.tcgaNormalCount})`}
                  className={`px-1.5 py-1 text-[11px] font-mono rounded border text-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white font-semibold'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {c.code}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Statistical Cutoffs */}
      <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          03. Statistical Cutoffs
        </h3>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">BH-FDR Threshold</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {params.fdrCutoff.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.01}
            max={0.1}
            step={0.01}
            value={params.fdrCutoff}
            onChange={(e) => onUpdateParams({ fdrCutoff: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">|log2FC| Cutoff</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {params.log2FcCutoff.toFixed(3)} ({Math.pow(2, params.log2FcCutoff).toFixed(2)}x)
            </span>
          </div>
          <input
            type="range"
            min={0.25}
            max={2.0}
            step={0.05}
            value={params.log2FcCutoff}
            onChange={(e) => onUpdateParams({ log2FcCutoff: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300">Correlation |r| Cutoff</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {params.rCutoff.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={0.7}
            step={0.05}
            value={params.rCutoff}
            onChange={(e) => onUpdateParams({ rCutoff: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Correlation
            </label>
            <select
              value={params.corrMethod}
              onChange={(e) => onUpdateParams({ corrMethod: e.target.value as CorrelationMethod })}
              className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
            >
              <option value="spearman">Spearman (default)</option>
              <option value="pearson">Pearson</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              TCGA-CDR Endpoint
            </label>
            <select
              value={params.survivalEndpoint}
              onChange={(e) => onUpdateParams({ survivalEndpoint: e.target.value as SurvivalEndpoint })}
              className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
            >
              <option value="OS">OS (Overall)</option>
              <option value="DSS">DSS (Disease-Specific)</option>
              <option value="DFI">DFI (Disease-Free)</option>
              <option value="PFI">PFI (Progression-Free)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            Survival Stratification
          </label>
          <select
            value={params.stratification}
            onChange={(e) => onUpdateParams({ stratification: e.target.value as StratificationMethod })}
            className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
          >
            <option value="median">Median Cutpoint</option>
            <option value="optimal_maxstat">Optimal Cutpoint (MaxStat)</option>
            <option value="quartiles">Top vs. Bottom Quartiles (Q4 vs Q1)</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={params.autoGtexFallback}
            onChange={(e) => onUpdateParams({ autoGtexFallback: e.target.checked })}
            className="accent-blue-600"
          />
          <span>Auto-switch to GTEx normals if n &lt; 10</span>
        </label>
      </section>

      {/* 4. Optional Compute Backend URL */}
      <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowAdvancedApi(!showAdvancedApi)}
          className="flex items-center justify-between w-full text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <span>04. Compute Backend</span>
          {showAdvancedApi ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {showAdvancedApi && (
          <div className="mt-2.5 space-y-2">
            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
              FastAPI Docker Endpoint (blank = standalone browser engine)
            </label>
            <input
              type="url"
              value={backendUrl}
              onChange={(e) => onBackendUrlChange(e.target.value)}
              placeholder="http://localhost:8000"
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
            />
          </div>
        )}
      </section>
    </aside>
  );
};
