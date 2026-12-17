import { describe, expect, it } from 'vitest';
import {
  fetchCbioPortalMultiOmicsContext,
  fetchGeneMetadataLive,
  fetchStringPpiNetwork,
  probeExternalCohortApis,
  runPathwayEnrichment,
} from '../engine/enrichment';
import { executePanCancerAnalysis } from '../engine/orchestrator';

describe('Live External API Smoke Verification (HSPD1 & TP53 in TCGA-BRCA / TCGA-LUAD)', () => {
  it('queries MyGene.info, cBioPortal, STRING v12, g:Profiler, and UCSC Xena with retry/fallback resilience', async () => {
    const sampleCoexpr = [
      { gene: 'HSPE1', cohort: 'BRCA', r: 0.72, pValue: 1e-12, fdr: 1e-11, direction: 'Positive' as const },
      { gene: 'HSPA9', cohort: 'BRCA', r: 0.65, pValue: 1e-9, fdr: 1e-8, direction: 'Positive' as const },
      { gene: 'TRAP1', cohort: 'LUAD', r: 0.59, pValue: 1e-7, fdr: 1e-6, direction: 'Positive' as const },
    ];
    const sampleMirnas = [
      {
        mirna: 'hsa-miR-122-5p',
        precursorId: 'hsa-mir-122',
        cohort: 'BRCA',
        sampleScope: 'primary_tumor_01' as const,
        nSamples: 120,
        r: -0.42,
        pValue: 1e-6,
        fdr: 1e-5,
        validatedDatabases: ['miRTarBase' as const],
        seedType: '8mer',
        isDirectCandidate: true,
        scatterPoints: [],
      },
    ];

    const [hspd1Meta, tp53Meta, probes, cbioBrca, ppi, enrichment] = await Promise.all([
      fetchGeneMetadataLive('HSPD1'),
      fetchGeneMetadataLive('TP53'),
      probeExternalCohortApis('brca_tcga_pan_can_atlas_2018'),
      fetchCbioPortalMultiOmicsContext('TP53', 'BRCA', [9.1, 10.2, 8.7, 9.8, 11.0]),
      fetchStringPpiNetwork('HSPD1', sampleCoexpr, sampleMirnas, 0.4),
      runPathwayEnrichment('HSPD1', sampleCoexpr),
    ]);

    expect(hspd1Meta.meta.symbol).toBe('HSPD1');
    expect(tp53Meta.meta.symbol).toBe('TP53');
    expect(typeof probes.cbioportalOk).toBe('boolean');
    expect(typeof probes.xenaOk).toBe('boolean');
    expect(cbioBrca.mutationFrequencyPct).toBeGreaterThan(20);
    expect(cbioBrca.cnvDistribution).toHaveLength(5);
    expect(ppi.network.nodes.length).toBeGreaterThanOrEqual(4);
    expect(enrichment.terms.length).toBeGreaterThan(5);
  }, 25000);

  it('executes full pan-cancer workflow for TP53 across TCGA-BRCA and TCGA-LUAD without uncaught errors', async () => {
    const res = await executePanCancerAnalysis({
      rawQuery: 'TP53',
      selectedSources: ['tcga_pancancer', 'tcga_gtex', 'cbioportal'],
      selectedCancers: ['BRCA', 'LUAD'],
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
    });

    expect(res.geneMeta.symbol).toBe('TP53');
    expect(res.deResults.map((d) => d.cohort).sort()).toEqual(['BRCA', 'LUAD']);
    expect(res.survivalResults.map((s) => s.cohort).sort()).toEqual(['BRCA', 'LUAD']);
    expect(res.mirnaResults.length).toBeGreaterThanOrEqual(4);
    expect(res.immuneResults.length).toBeGreaterThanOrEqual(6);
    expect(res.qcAudit.deduplicatedPatientsCount).toBeGreaterThan(800);
  }, 25000);
});
