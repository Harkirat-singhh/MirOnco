import React, { useState } from 'react';
import { ArrowRight, Dna, Film, FlaskConical, Upload } from 'lucide-react';
import { TCGA_CANCERS } from '../data/tcgaCatalog';

interface ScientificLandingCanvasProps {
  onSelectExampleQuery: (query: string, cancers?: string[]) => void;
  onOpenPipelineGuide: () => void;
  onTriggerCustomUpload: () => void;
  selectedCancersCount: number;
}

const PIPELINE_STAGES = [
  {
    id: 'barcode',
    step: '01',
    title: 'Barcode & Deduplication',
    metric: '-01 / -11 / -06',
    detail:
      'Parses 15-character TCGA barcodes strictly. Retains Primary Solid Tumor (-01) and Solid Tissue Normal (-11), isolates Metastatic (-06), and deduplicates to 1 sample per 12-character patient ID.',
  },
  {
    id: 'de',
    step: '02',
    title: 'Differential Expression',
    metric: 'Wilcoxon + limma eBayes',
    detail:
      'Two-sided Wilcoxon rank-sum and empirical Bayes moderated t-test with 95% log2FC confidence intervals and Benjamini-Hochberg FDR. Flags cohorts with n < 10 matched normals for GTEx reference.',
  },
  {
    id: 'mirna',
    step: '03',
    title: 'miRNA–mRNA Axis',
    metric: 'Spearman ρ · miRBase v22',
    detail:
      'Evaluates anti-correlated miRNAs strictly within Primary Tumor (-01) samples to prevent Simpson\'s Paradox, cross-referencing miRTarBase, TargetScan, and miRDB 3\'-UTR seed matches.',
  },
  {
    id: 'network',
    step: '04',
    title: 'Pathways & STRING PPI',
    metric: 'Expressed Universe ORA',
    detail:
      'Over-representation analysis (GO/KEGG/Reactome) constrained to the expressed transcriptome (N=18,450), preranked MSigDB Hallmark GSEA, and live Cytoscape.js STRING v12 PPI networks.',
  },
  {
    id: 'survival',
    step: '05',
    title: 'TCGA-CDR Survival',
    metric: 'KM · Cox PH · cox.zph',
    detail:
      'Curated OS, DSS, DFI, and PFI endpoints with Kaplan-Meier risk tables, Median/MaxStat/Quartile cutpoints, Multivariate Cox PH (age, sex, stage), Schoenfeld PH tests, and 1/3/5-yr ROC AUC.',
  },
  {
    id: 'ml',
    step: '06',
    title: 'Leakage-Free ML',
    metric: '5-Fold Inside-Fold CV',
    detail:
      'Splits train/test folds prior to Z-score standardization and target thresholding. Evaluates ElasticNet and Random Forest out-of-fold ROC-AUC, Sensitivity, Specificity, F1, or R².',
  },
];

const QUICK_AXES = [
  {
    title: 'HSPD1 (HSP60)–miRNA Axis',
    query: 'HSPD1',
    subtitle: 'Mitochondrial chaperonin · 13 Major Solid Tumors',
    cancers: ['BRCA', 'LUAD', 'LUSC', 'COAD', 'STAD', 'LIHC', 'KIRC', 'PRAD', 'HNSC', 'THCA', 'BLCA', 'UCEC', 'ESCA'],
  },
  {
    title: 'TP53–miR-34a Tumor Suppressor',
    query: 'TP53',
    subtitle: 'DNA damage & p53 checkpoint · BRCA, LUAD, COAD, LIHC',
    cancers: ['BRCA', 'LUAD', 'COAD', 'LIHC', 'OV', 'PAAD'],
  },
  {
    title: 'FUT8 Core Fucosylation Axis',
    query: 'FUT8',
    subtitle: 'N-glycan metastasis & PD-1 regulation · GI & Lung',
    cancers: ['LIHC', 'COAD', 'STAD', 'LUAD', 'LUSC', 'BRCA'],
  },
  {
    title: 'Free-Text Biomedical Query',
    query: 'EGFR miRNA survival in lung and brain cancer',
    subtitle: 'Auto-parses target, miRNA, survival & LUAD/LUSC/GBM/LGG',
    cancers: ['LUAD', 'LUSC', 'GBM', 'LGG'],
  },
];

export const ScientificLandingCanvas: React.FC<ScientificLandingCanvasProps> = ({
  onSelectExampleQuery,
  onOpenPipelineGuide,
  onTriggerCustomUpload,
  selectedCancersCount,
}) => {
  const [activeStageId, setActiveStageId] = useState<string>('barcode');
  const activeStage = PIPELINE_STAGES.find((s) => s.id === activeStageId) || PIPELINE_STAGES[0];

  const gtexCancers = TCGA_CANCERS.filter((c) => c.tcgaNormalCount < 10);

  return (
    <div className="space-y-6">
      {/* Main Scientific Welcome & Interactive Regulatory Schematic */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 xl:grid-cols-12 items-stretch">
          {/* Left Copy & Primary Action */}
          <div className="xl:col-span-6 p-6 lg:p-8 flex flex-col justify-between border-b xl:border-b-0 xl:border-r border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-blue-700 dark:text-blue-400 mb-3">
                <Dna className="w-4 h-4 shrink-0" />
                <span>TCGA-CDR · UCSC XENA · cBIOPORTAL · STRING v12 · g:PROFILER</span>
              </div>

              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Pan-Cancer Multi-Omics & Gene–miRNA Regulatory Workbench
              </h1>

              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Enter any HGNC gene symbol, Ensembl locus, mature or precursor miRNA, multi-gene signature, or natural-language biomedical query above, configure your {selectedCancersCount} selected cancer cohorts on the left, and click <strong className="text-slate-900 dark:text-white">Run Analysis</strong>.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenPipelineGuide}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5" />
                  Pipeline Flowchart &amp; Animated Video
                </button>

                <button
                  type="button"
                  onClick={onTriggerCustomUpload}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Analyze Custom CSV/TSV
                </button>
              </div>
            </div>

            {/* Quick-Launch Benchmark Queries */}
            <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Benchmark Regulatory Axes (Click to Run)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUICK_AXES.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onSelectExampleQuery(item.query, item.cancers)}
                    className="group text-left p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                      {item.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Scientific Vector Schematic (React SVG) */}
          <div className="xl:col-span-6 p-6 lg:p-8 bg-slate-50/60 dark:bg-[#090D14] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Post-Transcriptional Gene–miRNA Axis & Barcode Architecture
                </span>
                <span className="text-[11px] font-mono text-slate-400">GRCh38 · miRBase v22</span>
              </div>

              {/* Precision Scientific SVG Diagram */}
              <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-md p-4">
                <svg
                  viewBox="0 0 680 264"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Schematic of TCGA barcode filtering and mRNA 3'-UTR miRNA repression axis"
                >
                  <defs>
                    <pattern id="labGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path
                        d="M 20 0 L 0 0 0 20"
                        fill="none"
                        stroke="currentColor"
                        className="text-slate-200/60 dark:text-slate-800/70"
                        strokeWidth="0.6"
                      />
                    </pattern>
                  </defs>
                  <rect width="680" height="264" fill="url(#labGrid)" rx="4" />

                  {/* Section 1: TCGA Barcode Anatomy */}
                  <text x="16" y="24" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono font-semibold">
                    TCGA 15-CHAR BARCODE STRICT SAMPLE PARSING
                  </text>

                  {/* Barcode segments */}
                  <rect x="16" y="34" width="84" height="28" rx="3" className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" />
                  <text x="58" y="52" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold">TCGA</text>

                  <rect x="108" y="34" width="68" height="28" rx="3" className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" />
                  <text x="142" y="52" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold">A1</text>

                  <rect x="184" y="34" width="88" height="28" rx="3" className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" />
                  <text x="228" y="52" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold">A0SD</text>

                  {/* Highlighted Sample Code */}
                  <rect x="280" y="34" width="84" height="28" rx="3" className="fill-blue-600" />
                  <text x="322" y="52" textAnchor="middle" className="fill-white text-[11px] font-mono font-bold">-01A</text>

                  <text x="380" y="51" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
                    ← Sample Type Code (positions 14–15)
                  </text>

                  {/* Patient Dedup Bracket */}
                  <path d="M 16 68 L 16 74 L 272 74 L 272 68" fill="none" stroke="#0891B2" strokeWidth="1.5" />
                  <text x="144" y="88" textAnchor="middle" className="fill-teal-700 dark:fill-teal-400 text-[10px] font-mono">
                    12-char Patient Dedup (1 tumor / patient)
                  </text>

                  {/* Sample type callouts (Dedicated full-width 3-box row with zero overlap) */}
                  <rect x="16" y="102" width="208" height="28" rx="3" className="fill-blue-50 dark:fill-blue-950/60 stroke-blue-500" />
                  <text x="120" y="120" textAnchor="middle" className="fill-blue-700 dark:fill-blue-300 text-[10px] font-mono font-semibold">
                    Code 01 · Primary Tumor
                  </text>

                  <rect x="236" y="102" width="208" height="28" rx="3" className="fill-teal-50 dark:fill-teal-950/60 stroke-teal-600" />
                  <text x="340" y="120" textAnchor="middle" className="fill-teal-700 dark:fill-teal-300 text-[10px] font-mono font-semibold">
                    Code 11 · Solid Normal
                  </text>

                  <rect x="456" y="102" width="208" height="28" rx="3" className="fill-amber-50 dark:fill-amber-950/50 stroke-amber-500" strokeDasharray="3 2" />
                  <text x="560" y="120" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-[10px] font-mono font-semibold">
                    Code 06 · Excluded
                  </text>

                  {/* Section 2: mRNA 3'-UTR & miRNA Repression Schematic */}
                  <line x1="16" y1="146" x2="664" y2="146" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
                  <text x="16" y="164" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono font-semibold">
                    mRNA TRANSCRIPT &amp; 3&apos;-UTR miRNA SEED INTERACTION MODEL
                  </text>

                  {/* mRNA backbone */}
                  <line x1="20" y1="206" x2="660" y2="206" stroke="#64748B" strokeWidth="2.5" />
                  {/* 5' UTR */}
                  <rect x="28" y="196" width="72" height="20" rx="2" className="fill-slate-200 dark:fill-slate-700" />
                  <text x="64" y="210" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono">5&apos;-UTR</text>
                  {/* CDS */}
                  <rect x="108" y="190" width="244" height="32" rx="3" className="fill-blue-600" />
                  <text x="230" y="210" textAnchor="middle" className="fill-white text-[11px] font-mono font-semibold">
                    Coding Sequence (CDS · Target Gene)
                  </text>
                  {/* 3' UTR */}
                  <rect x="360" y="194" width="292" height="24" rx="2" className="fill-teal-50 dark:fill-teal-950/60 stroke-teal-600" />
                  <text x="506" y="210" textAnchor="middle" className="fill-teal-800 dark:fill-teal-300 text-[10px] font-mono font-semibold">
                    3&apos;-UTR Regulatory Region
                  </text>

                  {/* Repressive miRNA hairpins / seed bindings */}
                  <g>
                    <rect x="386" y="172" width="104" height="18" rx="2" className="fill-amber-600" />
                    <text x="438" y="184" textAnchor="middle" className="fill-white text-[9.5px] font-mono font-semibold">8mer-1a seed</text>
                    <line x1="438" y1="190" x2="438" y2="198" stroke="#D97706" strokeWidth="2" />

                    <rect x="518" y="172" width="104" height="18" rx="2" className="fill-rose-600" />
                    <text x="570" y="184" textAnchor="middle" className="fill-white text-[9.5px] font-mono font-semibold">7mer-m8 seed</text>
                    <line x1="570" y1="190" x2="570" y2="198" stroke="#DC2626" strokeWidth="2" />
                  </g>

                  <text x="340" y="246" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">
                    Primary Tumor (-01) Spearman ρ &lt; -0.30 · BH-FDR &lt; 0.05 · miRTarBase / TargetScan / miRDB
                  </text>
                </svg>
              </div>
            </div>

            {/* Interactive 6-Stage Methodology Selector */}
            <div className="mt-5">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {PIPELINE_STAGES.map((stage) => {
                  const active = stage.id === activeStageId;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveStageId(stage.id)}
                      className={`px-2 py-2 text-left rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white dark:bg-[#0D1119] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <div className={`text-[10px] font-mono ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                        {stage.step}
                      </div>
                      <div className="text-[11px] font-semibold truncate mt-0.5">{stage.title}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 p-3.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {activeStage.step}. {activeStage.title}
                  </span>
                  <span className="text-[11px] font-mono text-teal-700 dark:text-teal-400">
                    {activeStage.metric}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {activeStage.detail}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pan-Cancer Cohort Availability Matrix */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              TCGA 33-Cancer Reference Coverage &amp; GTEx Normal Fallback Map
            </h2>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>● Matched TCGA Normals (n ≥ 10)</span>
            <span className="text-amber-600 dark:text-amber-400">
              ▲ GTEx Recommended ({gtexCancers.length} cohorts with n &lt; 10)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-11 gap-2">
          {TCGA_CANCERS.map((c) => {
            const lowNormal = c.tcgaNormalCount < 10;
            const normalBarPct = Math.min(100, Math.round((c.tcgaNormalCount / 113) * 100));
            return (
              <div
                key={c.code}
                title={`${c.name} — Tumor: ${c.tcgaTumorCount}, TCGA Normal: ${c.tcgaNormalCount}, GTEx Normal: ${c.gtexNormalCount}`}
                className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {c.code}
                  </span>
                  <span
                    className={`text-[10px] font-mono ${
                      lowNormal ? 'text-amber-600 dark:text-amber-400' : 'text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    {lowNormal ? '▲' : '●'}
                  </span>
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-1">
                  T:{c.tcgaTumorCount} / N:{c.tcgaNormalCount}
                </div>
                <div className="mt-1.5 h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${lowNormal ? 'bg-amber-500' : 'bg-teal-600'}`}
                    style={{ width: `${Math.max(6, normalBarPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
