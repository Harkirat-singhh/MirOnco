import { ENSEMBL_TO_SYMBOL, HGNC_GENE_INDEX, MIRBASE_INDEX, TCGA_CANCERS } from '../data/tcgaCatalog';
import { AnalysisTabId, ParsedQuery } from '../types/bioinformatics';

const CANCER_KEYWORD_MAP: Record<string, string[]> = {
  breast: ['BRCA'],
  mammary: ['BRCA'],
  lung: ['LUAD', 'LUSC'],
  nsclc: ['LUAD', 'LUSC'],
  adenocarcinoma: ['LUAD'],
  squamous: ['LUSC', 'HNSC'],
  colon: ['COAD', 'READ'],
  colorectal: ['COAD', 'READ'],
  rectal: ['READ'],
  stomach: ['STAD'],
  gastric: ['STAD'],
  liver: ['LIHC'],
  hepatocellular: ['LIHC'],
  hcc: ['LIHC'],
  kidney: ['KIRC', 'KIRP', 'KICH'],
  renal: ['KIRC', 'KIRP'],
  prostate: ['PRAD'],
  thyroid: ['THCA'],
  bladder: ['BLCA'],
  urothelial: ['BLCA'],
  uterine: ['UCEC', 'UCS'],
  endometrial: ['UCEC'],
  esophageal: ['ESCA'],
  pancreatic: ['PAAD'],
  pancreas: ['PAAD'],
  ovarian: ['OV'],
  ovary: ['OV'],
  glioblastoma: ['GBM'],
  glioma: ['GBM', 'LGG'],
  brain: ['GBM', 'LGG'],
  cervical: ['CESC'],
  melanoma: ['SKCM'],
  sarcoma: ['SARC'],
  cholangiocarcinoma: ['CHOL'],
  adrenal: ['ACC'],
  leukemia: ['LAML'],
  lymphoma: ['DLBC'],
};

const STOP_WORDS = new Set([
  'IN', 'AND', 'OR', 'THE', 'OF', 'FOR', 'WITH', 'WITHOUT', 'BY', 'ON', 'AT', 'TO', 'FROM',
  'CANCER', 'CANCERS', 'TUMOR', 'TUMORS', 'CARCINOMA', 'SURVIVAL', 'EXPRESSION', 'MIRNA',
  'MIRNAS', 'PATHWAY', 'PATHWAYS', 'NETWORK', 'AXIS', 'ANALYSIS', 'PROGNOSIS', 'PROGNOSTIC',
  'DIFFERENTIAL', 'CORRELATION', 'COEXPRESSION', 'SIGNATURE', 'PAN', 'TCGA', 'GTEX', 'HIGH',
  'LOW', 'ROLE', 'REGULATION', 'PREDICTION', 'MACHINE', 'LEARNING', 'VS', 'VERSUS', 'IMMUNE',
  'CHECKPOINT', 'CHECKPOINTS', 'STAGE', 'SUBTYPE', 'MUTATION', 'CNV',
]);

const KNOWN_SYMBOLS = new Set([
  ...Object.keys(HGNC_GENE_INDEX),
  ...Object.values(ENSEMBL_TO_SYMBOL),
  'CD8A', 'CD8B', 'GZMA', 'PRF1', 'CTLA4', 'PDCD1', 'CD276', 'TIGIT', 'LAG3', 'FOXP3', 'IFNG',
  'CD163', 'MRC1', 'HSPE1', 'LONP1', 'CLPP', 'PHB', 'PHB2', 'NPM1', 'CCT2', 'CCT5', 'EIF4E',
  'CCNB1', 'CDK1', 'PLK1', 'TOP2A', 'RAD51', 'MDM2', 'CDKN1A', 'BAX', 'AKT1', 'STAT3', 'MET',
]);

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function suggestClosestIdentifiers(token: string): string[] {
  const upper = token.toUpperCase();
  const candidates = [
    ...Array.from(KNOWN_SYMBOLS),
    ...MIRBASE_INDEX.map((m) => m.mature),
  ];
  return candidates
    .map((cand) => ({ cand, dist: levenshtein(upper, cand.toUpperCase()) }))
    .filter((x) => x.dist <= 3)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3)
    .map((x) => x.cand);
}

export function normalizeMirnaId(rawToken: string): { mature: string; precursor: string; note?: string } {
  const cleaned = rawToken.trim();
  const lower = cleaned.toLowerCase();

  for (const entry of MIRBASE_INDEX) {
    if (entry.mature.toLowerCase() === lower) {
      return { mature: entry.mature, precursor: entry.precursor };
    }
    if (entry.precursor.toLowerCase() === lower) {
      return {
        mature: entry.mature,
        precursor: entry.precursor,
        note: `Normalized precursor ${cleaned} → mature ${entry.mature} (miRBase v22)`,
      };
    }
  }

  const withPrefix = lower.startsWith('hsa-') ? lower : `hsa-${lower}`;
  for (const entry of MIRBASE_INDEX) {
    if (entry.precursor.toLowerCase() === withPrefix || entry.mature.toLowerCase() === withPrefix) {
      return {
        mature: entry.mature,
        precursor: entry.precursor,
        note: `Normalized ${cleaned} → mature ${entry.mature} (miRBase v22)`,
      };
    }
  }

  const formatted = withPrefix
    .replace(/^hsa-mir-/i, 'hsa-miR-')
    .replace(/^hsa-let-/i, 'hsa-let-');
  const isPrecursor = !/-5p$|-3p$/i.test(formatted) && /^hsa-mir-/i.test(cleaned);
  const mature = isPrecursor ? `${formatted}-5p` : formatted;
  const precursor = formatted.replace(/hsa-miR-/i, 'hsa-mir-').replace(/-5p$|-3p$/i, '');
  return {
    mature,
    precursor,
    note: mature !== cleaned ? `Normalized ${cleaned} → ${mature}` : undefined,
  };
}

export function parseBiomedicalQuery(rawInput: string): ParsedQuery {
  const raw = rawInput.trim();
  const normalizationNotes: string[] = [];

  if (!raw) {
    return {
      raw: '',
      mode: 'gene',
      genes: [],
      mirnas: [],
      primaryTarget: '',
      targetType: 'gene',
      cancerHints: [],
      normalizationNotes: [],
      isValid: false,
      validationWarning: 'Please enter a gene symbol, Ensembl ID, miRNA, signature, or query.',
      suggestions: ['HSPD1', 'TP53', 'hsa-miR-122-5p'],
    };
  }

  // Reject pure punctuation / malformed symbols cleanly
  if (/^[^A-Za-z0-9]+$/.test(raw) || raw.length > 180) {
    return {
      raw,
      mode: 'gene',
      genes: [],
      mirnas: [],
      primaryTarget: raw.slice(0, 24),
      targetType: 'gene',
      cancerHints: [],
      normalizationNotes: [],
      isValid: false,
      validationWarning: 'Invalid query syntax. Enter an HGNC gene symbol (e.g., HSPD1), Ensembl ID, miRNA, GeneA / GeneB ratio, or comma-separated signature.',
      suggestions: ['HSPD1', 'TP53', 'HSPD1 / TP53', 'hsa-miR-122-5p'],
    };
  }

  // 1. Check for GeneA / GeneB ratio syntax (e.g., "HSPD1 / TP53" or "CD274/CD8A")
  const ratioMatch = raw.match(/^\s*([A-Za-z0-9-]+)\s*\/\s*([A-Za-z0-9-]+)\s*$/);
  if (ratioMatch) {
    const num = ratioMatch[1].toUpperCase();
    const den = ratioMatch[2].toUpperCase();
    if (num === den) {
      return {
        raw,
        mode: 'ratio',
        genes: [num, den],
        mirnas: [],
        primaryTarget: `${num} / ${den}`,
        targetType: 'gene',
        ratioNumerator: num,
        ratioDenominator: den,
        cancerHints: [],
        normalizationNotes: ['Warning: Numerator and denominator genes are identical (ratio = 0).'],
        isValid: false,
        validationWarning: `Ratio numerator and denominator cannot both be ${num}. Try "${num} / TP53".`,
        suggestions: [`${num} / TP53`, 'CD274 / CD8A', 'HSPD1 / HSP90AA1'],
      };
    }
    normalizationNotes.push(`Ratio log2 expression: log2(${num}) − log2(${den})`);
    return {
      raw,
      mode: 'ratio',
      genes: [num, den],
      mirnas: [],
      primaryTarget: `${num} / ${den}`,
      targetType: 'gene',
      ratioNumerator: num,
      ratioDenominator: den,
      cancerHints: [],
      normalizationNotes,
      isValid: true,
    };
  }

  // 2. Check for comma-separated multi-gene signature (z-score mean)
  if (raw.includes(',') && !/\s+(in|survival|mirna|cancer)\s+/i.test(raw)) {
    const tokens = raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const genes: string[] = [];
    const mirnas: string[] = [];

    for (const tok of tokens) {
      const upper = tok.toUpperCase();
      if (/^(hsa-)?(mir|let)-/i.test(tok)) {
        const norm = normalizeMirnaId(tok);
        mirnas.push(norm.mature);
        if (norm.note) normalizationNotes.push(norm.note);
      } else if (/^ENSG\d+(\.\d+)?$/i.test(upper)) {
        const stripped = upper.split('.')[0];
        const sym = ENSEMBL_TO_SYMBOL[stripped] || stripped;
        genes.push(sym);
        if (sym !== stripped) normalizationNotes.push(`Resolved Ensembl ${stripped} → HGNC ${sym}`);
      } else if (/^[A-Za-z][A-Za-z0-9-]{0,14}$/.test(tok)) {
        genes.push(upper);
      }
    }

    if (genes.length === 0 && mirnas.length === 0) {
      return {
        raw,
        mode: 'signature',
        genes: [],
        mirnas: [],
        primaryTarget: '',
        targetType: 'gene',
        cancerHints: [],
        normalizationNotes: [],
        isValid: false,
        validationWarning: 'No valid HGNC symbols or miRNAs found in comma-separated signature.',
        suggestions: ['HSPD1, HSPE1, HSPA9, TRAP1', 'CD274, CTLA4, PDCD1'],
      };
    }

    if (genes.length > 1) {
      normalizationNotes.push(`Signature score computed via mean Z-score across ${genes.length} genes`);
    }

    const primaryTarget = genes[0] || mirnas[0];
    return {
      raw,
      mode: genes.length + mirnas.length > 1 ? 'signature' : mirnas.length > 0 ? 'mirna' : 'gene',
      genes,
      mirnas,
      primaryTarget,
      targetType: genes.length > 0 ? 'gene' : 'mirna',
      cancerHints: [],
      normalizationNotes,
      isValid: true,
    };
  }

  // 3. Single Ensembl ID
  const singleEnsembl = raw.match(/^(ENSG\d+)(?:\.\d+)?$/i);
  if (singleEnsembl) {
    const id = singleEnsembl[1].toUpperCase();
    const symbol = ENSEMBL_TO_SYMBOL[id] || id;
    if (symbol !== id) {
      normalizationNotes.push(`Mapped Ensembl ${id} → HGNC symbol ${symbol}`);
    }
    return {
      raw,
      mode: 'ensembl',
      genes: [symbol],
      mirnas: [],
      primaryTarget: symbol,
      targetType: 'gene',
      cancerHints: [],
      normalizationNotes,
      isValid: true,
    };
  }

  // 4. Single miRNA ID
  if (/^(hsa-)?(miR|mir|let)-\d+[a-z]?(-[1-9])?(-[35]p)?$/i.test(raw)) {
    const norm = normalizeMirnaId(raw);
    if (norm.note) normalizationNotes.push(norm.note);
    const matchingEntry = MIRBASE_INDEX.find((m) => m.mature.toLowerCase() === norm.mature.toLowerCase());
    const linkedGenes = matchingEntry ? matchingEntry.targetGenes : ['HSPD1'];
    return {
      raw,
      mode: 'mirna',
      genes: linkedGenes,
      mirnas: [norm.mature],
      primaryTarget: norm.mature,
      targetType: 'mirna',
      cancerHints: [],
      suggestedTab: 'mirna',
      normalizationNotes,
      isValid: true,
    };
  }

  // 5. Single token HGNC symbol or typo check
  if (/^[A-Za-z0-9-]{2,18}$/.test(raw) && !CANCER_KEYWORD_MAP[raw.toLowerCase()]) {
    const upper = raw.toUpperCase();
    // Obvious invalid numeric-only or invalid miRNA typo check
    if (/^\d+$/.test(upper)) {
      return {
        raw,
        mode: 'gene',
        genes: [],
        mirnas: [],
        primaryTarget: upper,
        targetType: 'gene',
        cancerHints: [],
        normalizationNotes: [],
        isValid: false,
        validationWarning: `"${raw}" is a numeric ID without HGNC/Ensembl prefix. Try an HGNC symbol (e.g. HSPD1) or Ensembl ID (ENSG00000144381).`,
        suggestions: ['HSPD1', 'ENSG00000144381', 'TP53'],
      };
    }

    // Check close typo matches if not in local known symbols (still allow live MyGene lookup unless clearly malformed)
    const closest = !KNOWN_SYMBOLS.has(upper) ? suggestClosestIdentifiers(upper) : [];
    if (closest.length > 0 && upper.length >= 4 && !/^[A-Z0-9]+$/.test(raw) === false) {
      // Allow valid-looking gene symbols while offering typo hint if distance is 1
      const dist1 = closest.filter((c) => levenshtein(upper, c.toUpperCase()) === 1);
      if (dist1.length > 0) {
        normalizationNotes.push(`Did you mean ${dist1[0]}? Querying "${upper}" via MyGene.info.`);
      }
    }

    return {
      raw,
      mode: 'gene',
      genes: [upper],
      mirnas: [],
      primaryTarget: upper,
      targetType: 'gene',
      cancerHints: [],
      normalizationNotes,
      isValid: true,
      suggestions: closest.length > 0 ? closest : undefined,
    };
  }

  // 6. Free-text biomedical query parsing
  const lower = raw.toLowerCase();
  const cancerHints = new Set<string>();

  for (const [kw, codes] of Object.entries(CANCER_KEYWORD_MAP)) {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(lower)) {
      codes.forEach((c) => cancerHints.add(c));
    }
  }
  for (const c of TCGA_CANCERS) {
    if (new RegExp(`\\b${c.code}\\b`, 'i').test(raw)) {
      cancerHints.add(c.code);
    }
  }

  let suggestedTab: AnalysisTabId | undefined;
  if (/\bimmune|checkpoint|pd-l1|pdl1|ctla4|pdcd1|tigit|lag3\b/i.test(lower)) suggestedTab = 'immune';
  else if (/\bsurvival|prognos|kaplan|cox|os|dss|pfi\b/i.test(lower)) suggestedTab = 'survival';
  else if (/\bmirna|mir-|let-|ceRNA|axis|target\b/i.test(lower)) suggestedTab = 'mirna';
  else if (/\bpathway|kegg|go|reactome|gsea|network|ppi\b/i.test(lower)) suggestedTab = 'pathways';
  else if (/\bmachine learning|lasso|random forest|elasticnet|roc|auc\b/i.test(lower)) suggestedTab = 'ml';
  else if (/\bexpression|differential|fold|fc|tumor vs normal\b/i.test(lower)) suggestedTab = 'expression';

  const tokens = raw.replace(/[(),;]/g, ' ').split(/\s+/).filter(Boolean);
  const extractedGenes: string[] = [];
  const extractedMirnas: string[] = [];

  for (const tok of tokens) {
    if (/^(hsa-)?(miR|mir|let)-\d+/i.test(tok)) {
      const norm = normalizeMirnaId(tok);
      extractedMirnas.push(norm.mature);
      if (norm.note) normalizationNotes.push(norm.note);
    } else if (/^ENSG\d+/i.test(tok)) {
      const id = tok.split('.')[0].toUpperCase();
      const sym = ENSEMBL_TO_SYMBOL[id] || id;
      extractedGenes.push(sym);
      normalizationNotes.push(`Resolved Ensembl ${id} → ${sym}`);
    } else {
      const upper = tok.toUpperCase();
      if (KNOWN_SYMBOLS.has(upper)) {
        extractedGenes.push(upper);
      } else if (
        /^[A-Z][A-Z0-9]{1,9}$/.test(tok) &&
        !STOP_WORDS.has(upper) &&
        !TCGA_CANCERS.some((c) => c.code === upper)
      ) {
        extractedGenes.push(upper);
      } else if (tok.toLowerCase() === 'hsp60') {
        extractedGenes.push('HSPD1');
        normalizationNotes.push('Resolved alias HSP60 → HGNC HSPD1');
      } else if (tok.toLowerCase() === 'pdl1' || tok.toLowerCase() === 'pd-l1') {
        extractedGenes.push('CD274');
        normalizationNotes.push('Resolved alias PD-L1 → HGNC CD274');
      } else if (tok.toLowerCase() === 'her2') {
        extractedGenes.push('ERBB2');
        normalizationNotes.push('Resolved alias HER2 → HGNC ERBB2');
      }
    }
  }

  if (extractedGenes.length === 0 && extractedMirnas.length === 0) {
    return {
      raw,
      mode: 'freetext',
      genes: [],
      mirnas: [],
      primaryTarget: '',
      targetType: 'gene',
      cancerHints: Array.from(cancerHints),
      normalizationNotes,
      isValid: false,
      validationWarning: `Could not identify a valid gene or miRNA target in "${raw}". Include an HGNC symbol (e.g. HSPD1, TP53) or miRNA (e.g. hsa-miR-122-5p).`,
      suggestions: ['HSPD1 miRNA survival in breast and lung cancer', 'TP53', 'hsa-miR-122-5p'],
    };
  }

  const finalGenes = Array.from(new Set(extractedGenes));
  const primaryTarget = finalGenes[0] || extractedMirnas[0];

  if (cancerHints.size > 0) {
    normalizationNotes.push(`Detected target cohort(s): ${Array.from(cancerHints).join(', ')}`);
  }

  return {
    raw,
    mode: 'freetext',
    genes: finalGenes,
    mirnas: Array.from(new Set(extractedMirnas)),
    primaryTarget,
    targetType: finalGenes.length > 0 ? 'gene' : 'mirna',
    cancerHints: Array.from(cancerHints),
    suggestedTab,
    normalizationNotes,
    isValid: true,
  };
}
