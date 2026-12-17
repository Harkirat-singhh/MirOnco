import React, { useCallback, useEffect, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { CANCER_PRESETS } from './data/tcgaCatalog';
import { parseCustomMatrixCsv } from './engine/customParser';
import { executePanCancerAnalysis } from './engine/orchestrator';
import { parseBiomedicalQuery } from './engine/queryParser';
import {
  AnalysisParams,
  AnalysisTabId,
  CustomSampleRow,
  DatasetSourceId,
  FigureSettings,
  FullAnalysisResult,
  SampleScope,
} from './types/bioinformatics';
import {
  buildShareableUrl,
  parsePermalinkFromUrl,
  syncPermalinkToBrowser,
} from './utils/palettes';
import { FigureCustomizerBar } from './components/FigureCustomizerBar';
import { GeneLocusBanner } from './components/GeneLocusBanner';
import { ParameterSidebar } from './components/ParameterSidebar';
import { PipelineExplainerModal } from './components/PipelineExplainerModal';
import { ScientificLandingCanvas } from './components/ScientificLandingCanvas';
import { SearchCommandBar } from './components/SearchCommandBar';
import { ExpressionTab } from './components/tabs/ExpressionTab';
import { ImmuneTab } from './components/tabs/ImmuneTab';
import { MirnaTab } from './components/tabs/MirnaTab';
import { MlTab } from './components/tabs/MlTab';
import { PathwaysTab } from './components/tabs/PathwaysTab';
import { QcExportTab } from './components/tabs/QcExportTab';
import { SurvivalTab } from './components/tabs/SurvivalTab';

const DEFAULT_PARAMS: AnalysisParams = {
  fdrCutoff: 0.05,
  log2FcCutoff: 0.585,
  corrMethod: 'spearman',
  rCutoff: 0.3,
  survivalEndpoint: 'OS',
  stratification: 'median',
  sampleScope: 'primary_tumor_01',
  autoGtexFallback: true,
  mlModel: 'elasticnet',
  mlTask: 'classification',
  stringScoreThreshold: 0.4,
};

const MAJOR_13_CODES =
  CANCER_PRESETS.find((p) => p.id === 'major13')?.codes || [
    'BRCA', 'LUAD', 'LUSC', 'COAD', 'STAD', 'LIHC', 'KIRC', 'PRAD', 'HNSC', 'THCA', 'BLCA', 'UCEC', 'ESCA',
  ];

const TABS: { id: AnalysisTabId; label: string }[] = [
  { id: 'expression', label: 'Expression & DE' },
  { id: 'mirna', label: 'miRNA & Co-Expression' },
  { id: 'pathways', label: 'Pathways & Networks' },
  { id: 'immune', label: 'Immune & Checkpoints' },
  { id: 'survival', label: 'Survival' },
  { id: 'ml', label: 'ML Validation' },
  { id: 'qc', label: 'QC & Export' },
];

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [queryInput, setQueryInput] = useState('');
  const [selectedSources, setSelectedSources] = useState<DatasetSourceId[]>([
    'tcga_pancancer',
    'tcga_gtex',
  ]);
  const [selectedCancers, setSelectedCancers] = useState<string[]>(MAJOR_13_CODES);
  const [params, setParams] = useState<AnalysisParams>(DEFAULT_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTabId>('expression');
  const [figureSettings, setFigureSettings] = useState<FigureSettings>({
    palette: 'clinical',
    fontSize: 11.5,
  });
  const [customRows, setCustomRows] = useState<CustomSampleRow[] | undefined>(undefined);
  const [customFileSummary, setCustomFileSummary] = useState<string | null>(null);
  const [backendUrl, setBackendUrl] = useState('');
  const [isPipelineGuideOpen, setIsPipelineGuideOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorSuggestions, setErrorSuggestions] = useState<string[]>([]);
  const [result, setResult] = useState<FullAnalysisResult | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  const runPipeline = useCallback(
    async (overrides?: {
      rawQuery?: string;
      sources?: DatasetSourceId[];
      cancers?: string[];
      nextParams?: AnalysisParams;
      nextCustomRows?: CustomSampleRow[];
    }) => {
      const rawQ = (overrides?.rawQuery ?? queryInput).trim();
      if (!rawQ) return;

      setErrorMsg(null);
      setErrorSuggestions([]);

      const parsed = parseBiomedicalQuery(rawQ);
      if (!parsed.isValid) {
        setErrorMsg(parsed.validationWarning || 'Invalid biological query.');
        setErrorSuggestions(parsed.suggestions || ['HSPD1', 'TP53', 'hsa-miR-122-5p']);
        return;
      }

      setIsRunning(true);
      try {
        const cancersToRun =
          overrides?.cancers ??
          (parsed.cancerHints.length > 0 ? parsed.cancerHints : selectedCancers);

        if (parsed.cancerHints.length > 0 && !overrides?.cancers) {
          setSelectedCancers(parsed.cancerHints);
        }
        if (parsed.suggestedTab) {
          setActiveTab(parsed.suggestedTab);
        }

        const res = await executePanCancerAnalysis({
          rawQuery: rawQ,
          selectedSources: overrides?.sources ?? selectedSources,
          selectedCancers: cancersToRun,
          params: overrides?.nextParams ?? params,
          customRows: overrides?.nextCustomRows ?? customRows,
          backendUrl,
        });
        setResult(res);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Analysis pipeline failed.');
        setErrorSuggestions(parsed.suggestions || ['HSPD1', 'TP53', 'HSPD1 / TP53']);
      } finally {
        setIsRunning(false);
      }
    },
    [queryInput, selectedSources, selectedCancers, params, customRows, backendUrl]
  );

  // Restore shared permalink only when explicit ?q=...&run=1 is provided; stay idle on normal refresh
  useEffect(() => {
    const parsedLink = parsePermalinkFromUrl(window.location.search);
    if (parsedLink.sources && parsedLink.sources.length > 0) {
      setSelectedSources(parsedLink.sources);
    }
    if (parsedLink.cancers && parsedLink.cancers.length > 0) {
      setSelectedCancers(parsedLink.cancers);
    }
    if (parsedLink.params) {
      setParams(parsedLink.params);
    }
    if (parsedLink.tab) {
      setActiveTab(parsedLink.tab);
    }
    if (parsedLink.figure) {
      setFigureSettings(parsedLink.figure);
    }
    if (parsedLink.q) {
      setQueryInput(parsedLink.q);
      if (parsedLink.autoRun) {
        void runPipeline({
          rawQuery: parsedLink.q,
          sources: parsedLink.sources,
          cancers: parsedLink.cancers,
          nextParams: parsedLink.params,
        });
      }
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep browser URL synchronized with active analysis state for reproducibility
  useEffect(() => {
    if (!result || !queryInput.trim()) return;
    syncPermalinkToBrowser({
      q: queryInput,
      sources: selectedSources,
      cancers: selectedCancers,
      params,
      tab: activeTab,
      figure: figureSettings,
    });
  }, [result, queryInput, selectedSources, selectedCancers, params, activeTab, figureSettings]);

  const handleSelectExampleQuery = (query: string, cancers?: string[]) => {
    const nextCancers = cancers ?? selectedCancers;
    setQueryInput(query);
    if (cancers) setSelectedCancers(cancers);
    runPipeline({
      rawQuery: query,
      cancers: nextCancers,
    });
  };

  const handleResetWorkspace = () => {
    setResult(null);
    setQueryInput('');
    setErrorMsg(null);
    setErrorSuggestions([]);
    setActiveTab('expression');
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch {
      // ignore
    }
  };

  const handleCopyPermalink = () => {
    const shareUrl = buildShareableUrl({
      q: queryInput,
      sources: selectedSources,
      cancers: selectedCancers,
      params,
      tab: activeTab,
      figure: figureSettings,
    });
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl);
    }
  };

  const handleToggleSource = (src: DatasetSourceId) => {
    const next = selectedSources.includes(src)
      ? selectedSources.length > 1
        ? selectedSources.filter((s) => s !== src)
        : selectedSources
      : [...selectedSources, src];
    setSelectedSources(next);
    if (result && queryInput.trim()) {
      runPipeline({ sources: next });
    }
  };

  const handleUpdateParams = (patch: Partial<AnalysisParams>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if (result && queryInput.trim()) {
      runPipeline({ nextParams: next });
    }
  };

  const handleUploadCsvText = (text: string, filename: string) => {
    const parsed = parseCustomMatrixCsv(text);
    if (parsed.errors.length > 0) {
      setErrorMsg(parsed.errors[0]);
      return;
    }
    setCustomRows(parsed.rows);
    setCustomFileSummary(
      `${filename} · ${parsed.rows.length} samples · ${parsed.detectedMirnas.length} miRNAs`
    );
    const nextSources: DatasetSourceId[] = selectedSources.includes('custom_upload')
      ? selectedSources
      : [...selectedSources, 'custom_upload'];
    setSelectedSources(nextSources);
    const nextQuery = queryInput.trim() || 'CUSTOM_TARGET';
    if (!queryInput.trim()) setQueryInput(nextQuery);
    runPipeline({ rawQuery: nextQuery, sources: nextSources, nextCustomRows: parsed.rows });
  };

  const handleEnableGtex = () => {
    const nextSources: DatasetSourceId[] = selectedSources.includes('tcga_gtex')
      ? selectedSources
      : [...selectedSources, 'tcga_gtex'];
    const nextParams = { ...params, autoGtexFallback: true };
    setSelectedSources(nextSources);
    setParams(nextParams);
    if (result) {
      runPipeline({ sources: nextSources, nextParams });
    }
  };

  const sigDeCount = result ? result.deResults.filter((d) => d.significant).length : 0;
  const topMirna = result?.mirnaResults[0];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] px-6 py-3.5">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-8">
          <a
            href="#workspace"
            onClick={(e) => {
              e.preventDefault();
              handleResetWorkspace();
            }}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
          >
            OncoAxis
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#workspace"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Workspace
            </a>
            <a
              href="#methodology"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <a
              href="#deployment"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Deployment
            </a>
            <a
              href="#citations"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Citations
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsPipelineGuideOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pipeline Flowchart &amp; Guide
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main id="workspace" className="flex-1 flex flex-col max-w-[1600px] w-full mx-auto">
        <SearchCommandBar
          queryInput={queryInput}
          onQueryChange={setQueryInput}
          onRunAnalysis={(overrideQ) => runPipeline(overrideQ ? { rawQuery: overrideQ } : undefined)}
          onOpenPipelineGuide={() => setIsPipelineGuideOpen(true)}
          isRunning={isRunning}
        />

        <div className="flex-1 flex flex-col lg:flex-row">
          <ParameterSidebar
            selectedSources={selectedSources}
            onToggleSource={handleToggleSource}
            selectedCancers={selectedCancers}
            onSelectCancers={(codes) => {
              setSelectedCancers(codes);
              if (result && queryInput.trim()) {
                runPipeline({ cancers: codes });
              }
            }}
            params={params}
            onUpdateParams={handleUpdateParams}
            onUploadCsvText={handleUploadCsvText}
            customFileSummary={customFileSummary}
            backendUrl={backendUrl}
            onBackendUrlChange={setBackendUrl}
          />

          {/* Main Analytical Viewport with Subtle Precision Coordinate Grid */}
          <div className="flex-1 min-w-0 p-5 lg:p-6 space-y-5 bg-[radial-gradient(#cbd5e1_0.8px,transparent_0.8px)] dark:bg-[radial-gradient(#1e293b_0.8px,transparent_0.8px)] [background-size:20px_20px]">
            {errorMsg && (
              <div className="p-3.5 border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 rounded-md text-xs text-rose-800 dark:text-rose-200 space-y-2">
                <div>{errorMsg}</div>
                {errorSuggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-rose-700 dark:text-rose-300 font-medium">
                      Try query:
                    </span>
                    {errorSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setQueryInput(sug);
                          void runPipeline({ rawQuery: sug });
                        }}
                        className="px-2 py-0.5 font-mono text-xs bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 rounded hover:border-blue-500 text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Idle Toolbar when no active result yet */}
            {!result && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
                <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  ● Workbench Ready · {selectedCancers.length} Cohorts Selected · Endpoint: {params.survivalEndpoint} · FDR &lt; {params.fdrCutoff}
                </div>
                <button
                  type="button"
                  onClick={() => setIsDark(!isDark)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {isDark ? 'Lab Light' : 'Obsidian Dark'}
                </button>
              </div>
            )}

            {/* Computing Skeleton */}
            {isRunning && !result && (
              <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg p-8 space-y-4">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Executing Pan-Cancer Statistical Pipeline...
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Filtering TCGA 15-char barcodes (-01/-11) · Running Wilcoxon &amp; empirical Bayes DE · Screening miRNA–mRNA axis · Fitting Cox PH &amp; 5-fold CV...
                </div>
                <div className="grid grid-cols-4 gap-4 pt-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                  ))}
                </div>
              </div>
            )}

            {/* Ready Landing Canvas when no analysis has been triggered */}
            {!result && !isRunning && (
              <ScientificLandingCanvas
                onSelectExampleQuery={handleSelectExampleQuery}
                onOpenPipelineGuide={() => setIsPipelineGuideOpen(true)}
                onTriggerCustomUpload={() => {
                  if (!selectedSources.includes('custom_upload')) {
                    setSelectedSources([...selectedSources, 'custom_upload']);
                  }
                }}
                selectedCancersCount={selectedCancers.length}
              />
            )}

            {/* Active Analysis Results */}
            {result && (
              <>
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleResetWorkspace}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    New Query / Reset View
                  </button>
                </div>

                <GeneLocusBanner
                  result={result}
                  isDark={isDark}
                  onToggleDark={() => setIsDark(!isDark)}
                />

                {/* 4-Column Tabular Summary Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
                    <div className="text-xs uppercase tracking-wider text-slate-400">Cohorts Analyzed</div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                      {result.deResults.length}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {result.qcAudit.gtexFallbackCohorts.length > 0
                        ? `${result.qcAudit.gtexFallbackCohorts.length} using GTEx reference`
                        : 'Matched TCGA normals'}
                    </div>
                  </div>

                  <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
                    <div className="text-xs uppercase tracking-wider text-slate-400">
                      Deduplicated Tumors (-01)
                    </div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                      {result.qcAudit.deduplicatedPatientsCount.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {result.qcAudit.matchedNormal11Count.toLocaleString()} normal samples
                    </div>
                  </div>

                  <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
                    <div className="text-xs uppercase tracking-wider text-slate-400">
                      Significant DE Cohorts
                    </div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
                      {sigDeCount} / {result.deResults.length}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      BH-FDR &lt; {result.params.fdrCutoff} · |log2FC| ≥ {result.params.log2FcCutoff}
                    </div>
                  </div>

                  <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
                    <div className="text-xs uppercase tracking-wider text-slate-400">
                      Lead Regulatory Axis
                    </div>
                    <div className="text-lg font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1 truncate">
                      {topMirna ? `${topMirna.mirna}` : '—'}
                    </div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      {topMirna ? `r = ${topMirna.r.toFixed(3)} · ${topMirna.cohort}` : 'No miRNA match'}
                    </div>
                  </div>
                </div>

                <FigureCustomizerBar
                  settings={figureSettings}
                  onChange={setFigureSettings}
                  onCopyPermalink={handleCopyPermalink}
                />

                {/* 7 Analysis Tabs */}
                <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-t-lg px-2 overflow-x-auto">
                  <div className="flex items-center gap-1 min-w-max">
                    {TABS.map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Tab Stage */}
                <div>
                  {activeTab === 'expression' && (
                    <ExpressionTab
                      result={result}
                      onEnableGtex={handleEnableGtex}
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'mirna' && (
                    <MirnaTab
                      result={result}
                      onChangeSampleScope={(scope: SampleScope) =>
                        handleUpdateParams({ sampleScope: scope })
                      }
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'pathways' && (
                    <PathwaysTab
                      result={result}
                      onUpdateStringThreshold={(val) =>
                        handleUpdateParams({ stringScoreThreshold: val })
                      }
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'immune' && (
                    <ImmuneTab
                      result={result}
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'survival' && (
                    <SurvivalTab
                      result={result}
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'ml' && (
                    <MlTab
                      result={result}
                      onChangeModel={(mlModel) => handleUpdateParams({ mlModel })}
                      onChangeTask={(mlTask) => handleUpdateParams({ mlTask })}
                      figureSettings={figureSettings}
                      isDark={isDark}
                    />
                  )}
                  {activeTab === 'qc' && <QcExportTab result={result} />}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Methodology, Deployment & Citations Sections */}
      <section
        id="methodology"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] px-6 py-10"
      >
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              01. Scientific Rigor &amp; TCGA Safeguards
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              OncoAxis enforces 15-character TCGA barcode parsing (-01 Primary Solid Tumor, -11 Solid Tissue Normal, excluding -06 Metastatic from normal controls) and patient-level 12-character deduplication prior to survival, correlation, and cross-validation modeling. Cohorts with fewer than 10 matched normals automatically flag and support UCSC Xena Toil TCGA+GTEx reference switching.
            </p>
          </div>

          <div id="deployment">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              02. Dual-Mode Architecture ($0/Month Ready)
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              The React + TypeScript frontend deploys directly to GitHub Pages with a standalone client-side statistical engine and live MyGene.info, STRING v12, g:Profiler, cBioPortal, and UCSC Xena REST adapters. For full cohort matrix slicing via UCSC Xena/GDC and Python SciPy/Lifelines/Scikit-Learn compute, launch the included FastAPI Docker service via docker-compose.
            </p>
          </div>

          <div id="citations">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              03. Standardized Reference Frameworks
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Clinical endpoints (OS, DSS, DFI, PFI) adhere to the TCGA Pan-Cancer Clinical Data Resource (TCGA-CDR). Over-representation analysis constrains the statistical universe to the expressed transcriptome rather than unadjusted whole-genome counts, and predictive models enforce pre-split fold isolation to eliminate data leakage.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>OncoAxis Pan-Cancer Explorer · Open-Source Multi-Omics Platform (Apache-2.0)</span>
          <span>TCGA-CDR · UCSC Xena · cBioPortal · STRING v12 · g:Profiler · miRTarBase</span>
        </div>
      </footer>

      <PipelineExplainerModal
        isOpen={isPipelineGuideOpen}
        onClose={() => setIsPipelineGuideOpen(false)}
        onRunGuidedExample={handleSelectExampleQuery}
      />
    </div>
  );
}
