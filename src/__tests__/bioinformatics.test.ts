import { describe, expect, it } from 'vitest';
import {
  adjustBenjaminiHochberg,
  deduplicateSamplesByPatient,
  moderatedDifferentialTest,
  parseTcgaBarcode,
  pearsonCorrelation,
  spearmanCorrelation,
  wilcoxonRankSum,
} from '../engine/statistics';
import {
  computeKaplanMeier,
  computeMultiStratumKaplanMeier,
  runCohortSurvivalAnalysis,
  SurvivalPatient,
} from '../engine/survival';
import { runLeakageFreeMlValidation } from '../engine/ml';
import { parseBiomedicalQuery } from '../engine/queryParser';
import { executePanCancerAnalysis } from '../engine/orchestrator';
import { parseCustomMatrixCsv } from '../engine/customParser';
import { parsePermalinkFromUrl } from '../utils/palettes';

describe('TCGA Barcode Parsing & Patient Deduplication', () => {
  it('strictly classifies 01 Primary Tumor, 11 Solid Normal, and 06 Metastatic', () => {
    const t01 = parseTcgaBarcode('TCGA-A1-A0SD-01A-11R-A115-07');
    const n11 = parseTcgaBarcode('TCGA-A1-A0SD-11A-11R-A115-07');
    const m06 = parseTcgaBarcode('TCGA-A1-A0SD-06A-11R-A115-07');

    expect(t01.patientId).toBe('TCGA-A1-A0SD');
    expect(t01.sampleTypeCode).toBe('01');
    expect(n11.sampleTypeCode).toBe('11');
    expect(m06.sampleTypeCode).toBe('06');
  });

  it('deduplicates multiple vials/aliquots per patient and excludes -06 metastatic from normal/primary slices', () => {
    const samples = [
      { sampleId: 'TCGA-BH-A0H7-01A-11R', val: 9.2 },
      { sampleId: 'TCGA-BH-A0H7-01B-21R', val: 9.5 }, // duplicate patient
      { sampleId: 'TCGA-BH-A0H7-11A-11R', val: 7.1 }, // normal, skipped in 01 scope
      { sampleId: 'TCGA-BH-A0H9-06A-11R', val: 11.4 }, // metastatic excluded
      { sampleId: 'TCGA-BH-A0HA-01A-11R', val: 8.8 },
    ];
    const res = deduplicateSamplesByPatient(samples, '01');
    expect(res.kept).toHaveLength(2);
    expect(res.duplicatesRemoved).toBe(1);
    expect(res.metastaticExcluded).toBe(1);
    expect(res.kept.map((s) => s.sampleId)).toEqual([
      'TCGA-BH-A0H7-01A-11R',
      'TCGA-BH-A0HA-01A-11R',
    ]);
  });
});

describe('Statistical Engine Accuracy & Edge-Case Hardening', () => {
  it('computes accurate Wilcoxon rank-sum and empirical Bayes moderated t-test with 95% CI', () => {
    const tumor = [10.4, 10.8, 11.2, 10.9, 11.5, 10.7, 11.1, 10.6];
    const normal = [7.9, 8.1, 7.8, 8.3, 8.0, 7.7, 8.2, 8.1];

    const wil = wilcoxonRankSum(tumor, normal);
    expect(wil.pValue).toBeLessThan(0.001);

    const mod = moderatedDifferentialTest(tumor, normal);
    expect(mod.log2FC).toBeGreaterThan(2.5);
    expect(mod.ci95Low).toBeLessThan(mod.log2FC);
    expect(mod.ci95High).toBeGreaterThan(mod.log2FC);
    expect(mod.pValue).toBeLessThan(0.001);
  });

  it('handles empty intersections, all-zero miRNA vectors, and NaN/Infinity without crashing or producing NaN', () => {
    expect(wilcoxonRankSum([], [1, 2, 3])).toEqual({ uStat: 0, z: 0, pValue: 1 });
    expect(moderatedDifferentialTest([1], [2])).toEqual({
      log2FC: 0,
      ci95Low: 0,
      ci95High: 0,
      moderatedT: 0,
      pValue: 1,
    });

    // All-zero miRNA vector
    const zeroVec = [0, 0, 0, 0, 0, 0, 0];
    const geneVec = [8.1, 9.2, 8.8, 9.5, 10.1, 8.4, 9.0];
    const spZero = spearmanCorrelation(zeroVec, geneVec);
    expect(Number.isFinite(spZero.r)).toBe(true);
    expect(spZero.r).toBe(0);
    expect(spZero.pValue).toBe(1);

    // Mixed NaN / Infinity
    const noisyX = [1, 2, NaN, 3, Infinity, 4, 5, -Infinity, 6];
    const noisyY = [2, 4, 10, 6, 12, 8, 10, 14, 12];
    const pe = pearsonCorrelation(noisyX, noisyY);
    expect(Number.isFinite(pe.r)).toBe(true);
    expect(pe.r).toBeGreaterThan(0.99);
    expect(pe.pValue).toBeLessThan(0.001);
  });

  it('preserves BH-FDR bounds and monotonicity', () => {
    const rawP = [0.001, 0.04, 0.02, 0.5, NaN, -1];
    const fdr = adjustBenjaminiHochberg(rawP);
    expect(fdr).toHaveLength(6);
    expect(fdr[0]).toBeLessThanOrEqual(fdr[2]);
    expect(fdr[2]).toBeLessThanOrEqual(fdr[1]);
    expect(fdr.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)).toBe(true);
  });

  it('computes Kaplan-Meier, Cox PH hazard ratios, and multi-stratum KM across Stage I-IV', () => {
    const patients: SurvivalPatient[] = [];
    for (let i = 0; i < 60; i++) {
      const isHigh = i >= 30;
      patients.push({
        patientId: `TCGA-XX-${String(i).padStart(4, '0')}`,
        expr: isHigh ? 10.5 + (i % 5) * 0.2 : 7.5 + (i % 5) * 0.2,
        time: isHigh ? 8 + (i % 15) : 34 + (i % 24),
        event: isHigh ? 1 : i % 3 === 0 ? 1 : 0,
        age: 55 + (i % 18),
        sex: (i % 2) as 0 | 1,
        stage: ((i % 4) + 1) as 1 | 2 | 3 | 4,
      });
    }

    const km = computeKaplanMeier(patients, (p) => p.expr >= 9.0);
    expect(km.logRankP).toBeLessThan(0.01);

    const res = runCohortSurvivalAnalysis('BRCA', 'Breast Carcinoma', 'OS', 'median', patients);
    expect(res.hrUni).toBeGreaterThan(1.5);
    expect(res.coxMultiHr).toBeGreaterThan(1.2);
    expect(res.phAssumptionP).toBeGreaterThanOrEqual(0);
    expect(res.rocCurves).toHaveLength(3);

    const multiKm = computeMultiStratumKaplanMeier([
      { label: 'Stage I', patients: patients.slice(0, 15).map((p) => ({ time: p.time + 20, event: 0 as 0 | 1 })) },
      { label: 'Stage IV', patients: patients.slice(30, 45).map((p) => ({ time: p.time, event: 1 as 0 | 1 })) },
    ]);
    expect(multiKm.curves).toHaveLength(2);
    expect(Number.isFinite(multiKm.logRankP)).toBe(true);
  });

  it('runs leakage-free 5-fold CV without leakage and handles tiny sample sizes safely', () => {
    const X: number[][] = [];
    const y: number[] = [];
    for (let i = 0; i < 60; i++) {
      const sig = i >= 30 ? 2.0 : -2.0;
      X.push([sig + (i % 3) * 0.1, -sig * 0.7, (i % 7) * 0.05]);
      y.push(10 + sig * 0.8 + (i % 4) * 0.05);
    }

    const cls = runLeakageFreeMlValidation(
      { cohort: 'BRCA', featureNames: ['HSPE1', 'hsa-miR-122-5p', 'NOISE'], X, yContinuous: y },
      'elasticnet',
      'classification'
    );
    expect(cls.metrics.rocAuc).toBeGreaterThan(0.85);

    const tiny = runLeakageFreeMlValidation(
      { cohort: 'ACC', featureNames: ['F1'], X: [[1], [2]], yContinuous: [1, 2] },
      'random_forest',
      'regression'
    );
    expect(tiny.cvFolds).toBe(0);
  });
});

describe('Universal Query Parser & Validation', () => {
  it('normalizes HGNC, Ensembl, precursor miRNA, signatures, ratios, and free-text queries', () => {
    expect(parseBiomedicalQuery('HSPD1').primaryTarget).toBe('HSPD1');
    expect(parseBiomedicalQuery('ENSG00000144381').primaryTarget).toBe('HSPD1');

    const preMir = parseBiomedicalQuery('hsa-mir-122');
    expect(preMir.isValid).toBe(true);
    expect(preMir.mirnas[0]).toBe('hsa-miR-122-5p');

    const sig = parseBiomedicalQuery('HSPD1, HSPE1, HSPA9');
    expect(sig.mode).toBe('signature');
    expect(sig.genes).toEqual(['HSPD1', 'HSPE1', 'HSPA9']);

    const ratio = parseBiomedicalQuery('HSPD1 / TP53');
    expect(ratio.mode).toBe('ratio');
    expect(ratio.ratioNumerator).toBe('HSPD1');
    expect(ratio.ratioDenominator).toBe('TP53');

    const freetext = parseBiomedicalQuery('HSPD1 miRNA survival in breast and lung cancer');
    expect(freetext.isValid).toBe(true);
    expect(freetext.genes).toContain('HSPD1');
    expect(freetext.cancerHints).toEqual(['BRCA', 'LUAD', 'LUSC']);
    expect(freetext.suggestedTab).toBe('survival');
  });

  it('rejects invalid or malformed queries cleanly with actionable suggestions', () => {
    const empty = parseBiomedicalQuery('   ');
    expect(empty.isValid).toBe(false);

    const punct = parseBiomedicalQuery('!@#$%');
    expect(punct.isValid).toBe(false);
    expect(punct.suggestions?.length).toBeGreaterThan(0);

    const numOnly = parseBiomedicalQuery('123456');
    expect(numOnly.isValid).toBe(false);

    const sameRatio = parseBiomedicalQuery('HSPD1 / HSPD1');
    expect(sameRatio.isValid).toBe(false);

    const noTargetText = parseBiomedicalQuery('survival analysis in cancer');
    expect(noTargetText.isValid).toBe(false);
  });
});

describe('Custom CSV Parser, Permalink Sync & Standalone Fallback Pipeline', () => {
  it('parses custom TSV/CSV matrices while separating -01 and -11 barcodes', () => {
    const csv = [
      'sample_id,cohort,target_expr,hsa-miR-122-5p,os_time,os_event,stage',
      'TCGA-A1-0001-01A,BRCA,10.5,3.2,24,1,2',
      'TCGA-A1-0001-11A,BRCA,8.1,6.4,60,0,2',
      'TCGA-A1-0002-01A,BRCA,11.1,2.8,18,1,3',
    ].join('\n');

    const parsed = parseCustomMatrixCsv(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.rows[1].sampleTypeCode).toBe('11');
  });

  it('does NOT auto-run without run=1 in URL query params', () => {
    const noRun = parsePermalinkFromUrl('?q=HSPD1&tab=immune');
    expect(noRun.autoRun).toBe(false);

    const withRun = parsePermalinkFromUrl('?q=HSPD1%20/%20TP53&run=1&pal=okabe_ito&fs=13&tab=immune');
    expect(withRun.autoRun).toBe(true);
    expect(withRun.q).toBe('HSPD1 / TP53');
    expect(withRun.figure?.palette).toBe('okabe_ito');
    expect(withRun.tab).toBe('immune');
  });

  it('executes end-to-end analysis with automatic fallback when custom FastAPI backend is offline', async () => {
    const res = await executePanCancerAnalysis({
      rawQuery: 'HSPD1 / TP53',
      selectedSources: ['tcga_pancancer', 'tcga_gtex'],
      selectedCancers: ['BRCA', 'PAAD'],
      params: {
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
      },
      backendUrl: 'http://127.0.0.1:59999', // intentionally offline to verify graceful fallback
    });

    expect(res.deResults).toHaveLength(2);
    // PAAD has <10 matched TCGA normals, verify GTEx reference switch
    const paad = res.deResults.find((d) => d.cohort === 'PAAD');
    expect(paad?.normalSource).toBe('GTEx Reference Normal');
    expect(res.immuneResults.some((i) => i.marker.includes('CD274'))).toBe(true);
    expect(res.multiOmicsContext.cnvDistribution).toHaveLength(5);
    expect(res.clinicalSamplesByCohort['BRCA'].length).toBeGreaterThan(20);
    expect(res.qcAudit.liveApisAttempted.some((a) => a.service.includes('FastAPI') && a.status === 'Fallback Used')).toBe(true);
  });
});
