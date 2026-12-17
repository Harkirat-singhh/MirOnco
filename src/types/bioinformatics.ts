export type QueryMode = 'gene' | 'ensembl' | 'mirna' | 'signature' | 'ratio' | 'freetext';

export type DatasetSourceId =
  | 'tcga_pancancer'
  | 'tcga_gtex'
  | 'cbioportal'
  | 'custom_upload';

export type SurvivalEndpoint = 'OS' | 'DSS' | 'DFI' | 'PFI';
export type StratificationMethod = 'median' | 'optimal_maxstat' | 'quartiles';
export type CorrelationMethod = 'spearman' | 'pearson';
export type SampleScope = 'primary_tumor_01' | 'normal_11';
export type ClinicalStratifyBy = 'none' | 'stage' | 'sex' | 'subtype';

export type AnalysisTabId =
  | 'expression'
  | 'mirna'
  | 'pathways'
  | 'immune'
  | 'survival'
  | 'ml'
  | 'qc';

export type ChartPaletteId = 'clinical' | 'okabe_ito' | 'viridis' | 'monochrome';

export interface FigureSettings {
  palette: ChartPaletteId;
  fontSize: 10 | 11.5 | 13 | 15;
}

export interface ParsedQuery {
  raw: string;
  mode: QueryMode;
  genes: string[];
  mirnas: string[];
  primaryTarget: string;
  targetType: 'gene' | 'mirna';
  ratioNumerator?: string;
  ratioDenominator?: string;
  cancerHints: string[];
  suggestedTab?: AnalysisTabId;
  normalizationNotes: string[];
  isValid: boolean;
  validationWarning?: string;
  suggestions?: string[];
}

export interface AnalysisParams {
  fdrCutoff: number;
  log2FcCutoff: number;
  corrMethod: CorrelationMethod;
  rCutoff: number;
  survivalEndpoint: SurvivalEndpoint;
  stratification: StratificationMethod;
  sampleScope: SampleScope;
  autoGtexFallback: boolean;
  mlModel: 'elasticnet' | 'random_forest';
  mlTask: 'classification' | 'regression';
  stringScoreThreshold: number;
}

export interface TcgaCancerInfo {
  code: string;
  name: string;
  organGroup: 'Solid' | 'Gynecological' | 'GI Tract' | 'Hematologic' | 'CNS' | 'Endocrine' | 'Other';
  isMajor13: boolean;
  tcgaTumorCount: number;
  tcgaNormalCount: number;
  gtexNormalCount: number;
  gtexTissueLabel: string;
  cbioportalStudyId: string;
}

export interface CustomSampleRow {
  sampleId: string;
  patientId: string;
  sampleTypeCode: '01' | '11' | '06';
  cohort: string;
  expression: number;
  mirnaValues: Record<string, number>;
  geneValues: Record<string, number>;
  osTime: number;
  osEvent: 0 | 1;
  dssTime: number;
  dssEvent: 0 | 1;
  dfiTime: number;
  dfiEvent: 0 | 1;
  pfiTime: number;
  pfiEvent: 0 | 1;
  age: number;
  sex: 0 | 1;
  stage: 1 | 2 | 3 | 4;
  subtype?: string;
}

export interface ClinicalSampleStratum {
  patientId: string;
  cohort: string;
  expr: number;
  stage: 'Stage I' | 'Stage II' | 'Stage III' | 'Stage IV';
  sex: 'Female' | 'Male';
  subtype: string;
  time: number;
  event: 0 | 1;
  age: number;
}

export interface DifferentialExpressionResult {
  cohort: string;
  cancerName: string;
  nTumor: number;
  nNormal: number;
  normalSource: 'TCGA Matched Normal (-11)' | 'GTEx Reference Normal' | 'Custom Upload Normal';
  lowNormalFlag: boolean;
  tumorMedian: number;
  normalMedian: number;
  log2FC: number;
  ci95Low: number;
  ci95High: number;
  wilcoxonP: number;
  moderatedTP: number;
  fdr: number;
  significant: boolean;
  direction: 'Up' | 'Down' | 'NS';
  tumorValues: number[];
  normalValues: number[];
}

export interface MirnaCorrelationResult {
  mirna: string;
  precursorId: string;
  cohort: string;
  sampleScope: SampleScope;
  nSamples: number;
  r: number;
  pValue: number;
  fdr: number;
  validatedDatabases: ('miRTarBase' | 'TargetScan' | 'miRDB')[];
  seedType: string;
  isDirectCandidate: boolean;
  scatterPoints: { x: number; y: number; sampleId: string }[];
}

export interface ImmuneCorrelationResult {
  marker: string;
  category: 'Immune Checkpoint' | 'Immune Signature';
  cohort: string;
  sampleScope: SampleScope;
  nSamples: number;
  r: number;
  pValue: number;
  fdr: number;
  biologicalRole: string;
  scatterPoints: { x: number; y: number; sampleId: string }[];
}

export interface MultiOmicsContextResult {
  gene: string;
  cohort: string;
  studyId: string;
  totalProfiled: number;
  mutationFrequencyPct: number;
  mutationCount: number;
  mutationBreakdown: {
    missense: number;
    truncating: number;
    splice: number;
    inframe: number;
  };
  cnvDistribution: {
    category: 'Deep Deletion' | 'Shallow Deletion' | 'Diploid' | 'Gain' | 'Amplification';
    n: number;
    medianExpr: number;
    values: number[];
  }[];
  cnvSpearmanR: number;
  cnvSpearmanP: number;
  source: 'cBioPortal Live API' | 'cBioPortal PanCan Atlas Reference';
}

export interface CoexpressionGeneResult {
  gene: string;
  cohort: string;
  r: number;
  pValue: number;
  fdr: number;
  direction: 'Positive' | 'Negative';
}

export interface EnrichmentTerm {
  source: 'GO:BP' | 'GO:MF' | 'GO:CC' | 'KEGG' | 'REAC' | 'MSigDB_H';
  termId: string;
  termName: string;
  pValue: number;
  fdr: number;
  nes?: number;
  intersectionSize: number;
  querySize: number;
  backgroundSize: number;
  genes: string[];
  isLiveApi: boolean;
}

export interface PpiNode {
  id: string;
  label: string;
  role: 'query' | 'coexpressed' | 'mirna' | 'interactor';
  score: number;
}

export interface PpiEdge {
  source: string;
  target: string;
  weight: number;
  kind: 'ppi' | 'mirna_repression' | 'coexpression';
  label: string;
}

export interface PpiNetworkData {
  nodes: PpiNode[];
  edges: PpiEdge[];
  source: 'STRING v12 Live API' | 'STRING Reference + Regulatory Model';
}

export interface KmCurvePoint {
  time: number;
  survival: number;
  ciLow: number;
  ciHigh: number;
  atRisk: number;
}

export interface RiskTableRow {
  timeMonth: number;
  highAtRisk: number;
  lowAtRisk: number;
}

export interface SurvivalCohortResult {
  cohort: string;
  cancerName: string;
  endpoint: SurvivalEndpoint;
  nPatients: number;
  events: number;
  cutoffValue: number;
  stratification: StratificationMethod;
  highLabel: string;
  lowLabel: string;
  highN: number;
  lowN: number;
  logRankP: number;
  fdr: number;
  hrUni: number;
  hrUniCiLow: number;
  hrUniCiHigh: number;
  coxMultiHr: number;
  coxMultiCiLow: number;
  coxMultiCiHigh: number;
  coxMultiP: number;
  phAssumptionP: number;
  phViolated: boolean;
  rocAuc1y: number;
  rocAuc3y: number;
  rocAuc5y: number;
  kmHigh: KmCurvePoint[];
  kmLow: KmCurvePoint[];
  riskTable: RiskTableRow[];
  rocCurves: {
    horizonYears: 1 | 3 | 5;
    fpr: number[];
    tpr: number[];
    auc: number;
  }[];
}

export interface MlValidationResult {
  cohort: string;
  modelName: 'ElasticNet (L1/L2 Coordinate Descent)' | 'Random Forest (50 Trees, Out-of-Fold)';
  taskType: 'classification' | 'regression';
  cvFolds: number;
  nSamples: number;
  nFeatures: number;
  metrics: {
    rocAuc?: number;
    sensitivity?: number;
    specificity?: number;
    f1?: number;
    r2?: number;
    rmse?: number;
  };
  rocCurve?: {
    fpr: number[];
    tpr: number[];
    auc: number;
  };
  scatterPred?: {
    actual: number;
    predicted: number;
  }[];
  featureImportances: {
    feature: string;
    importance: number;
    direction: 'Positive' | 'Negative' | 'Non-linear';
  }[];
  leakageSafeguards: string[];
}

export interface QcAuditReport {
  rawSamplesCount: number;
  primaryTumor01Count: number;
  matchedNormal11Count: number;
  metastatic06Excluded: number;
  duplicatesRemoved: number;
  deduplicatedPatientsCount: number;
  cohortsFlaggedLowNormal: string[];
  gtexFallbackCohorts: string[];
  backgroundUniverseSize: number;
  liveApisAttempted: {
    service: string;
    status: 'Connected' | 'Fallback Used' | 'Custom Upload';
    detail: string;
  }[];
  executionTimeMs: number;
  methodsSnippet: string;
  citations: string[];
}

export interface GeneMetadata {
  symbol: string;
  ensemblId: string;
  hgncId: string;
  fullName: string;
  summary: string;
  chromosome: string;
  source: 'MyGene.info Live' | 'HGNC/miRBase Curated Index';
}

export interface FullAnalysisResult {
  query: ParsedQuery;
  geneMeta: GeneMetadata;
  params: AnalysisParams;
  selectedSources: DatasetSourceId[];
  selectedCancers: string[];
  deResults: DifferentialExpressionResult[];
  mirnaResults: MirnaCorrelationResult[];
  immuneResults: ImmuneCorrelationResult[];
  multiOmicsContext: MultiOmicsContextResult;
  clinicalSamplesByCohort: Record<string, ClinicalSampleStratum[]>;
  coexpressionResults: CoexpressionGeneResult[];
  enrichmentTerms: EnrichmentTerm[];
  ppiNetwork: PpiNetworkData;
  survivalResults: SurvivalCohortResult[];
  mlResult: MlValidationResult;
  qcAudit: QcAuditReport;
  timestampIso: string;
}
