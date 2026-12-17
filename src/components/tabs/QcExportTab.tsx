import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Copy, FileSpreadsheet, FileText } from 'lucide-react';
import { FullAnalysisResult } from '../../types/bioinformatics';

interface QcExportTabProps {
  result: FullAnalysisResult;
}

export const QcExportTab: React.FC<QcExportTabProps> = ({ result }) => {
  const [copiedMethods, setCopiedMethods] = useState(false);
  const qc = result.qcAudit;

  const downloadExcelWorkbook = () => {
    const wb = XLSX.utils.book_new();

    const deSheet = XLSX.utils.json_to_sheet(
      result.deResults.map((d) => ({
        Cohort: d.cohort,
        Cancer_Name: d.cancerName,
        Primary_Tumor_N: d.nTumor,
        Normal_N: d.nNormal,
        Normal_Source: d.normalSource,
        Low_Normal_Flag: d.lowNormalFlag ? 'Yes (<10)' : 'No',
        Tumor_Median_Log2: d.tumorMedian,
        Normal_Median_Log2: d.normalMedian,
        log2FC: d.log2FC,
        CI95_Low: d.ci95Low,
        CI95_High: d.ci95High,
        Wilcoxon_P: d.wilcoxonP,
        Moderated_t_P: d.moderatedTP,
        BH_FDR: d.fdr,
        Direction: d.significant ? d.direction : 'NS',
      }))
    );
    XLSX.utils.book_append_sheet(wb, deSheet, 'Differential_Expression');

    const mirnaSheet = XLSX.utils.json_to_sheet(
      result.mirnaResults.map((m) => ({
        Mature_miRNA: m.mirna,
        Precursor_ID: m.precursorId,
        Cohort: m.cohort,
        Sample_Scope: m.sampleScope,
        Samples_N: m.nSamples,
        Correlation_r: m.r,
        P_Value: m.pValue,
        BH_FDR: m.fdr,
        Validated_DBs: m.validatedDatabases.join(', '),
        Seed_Match: m.seedType,
        Direct_Repressor_Candidate: m.isDirectCandidate ? 'Yes' : 'No',
      }))
    );
    XLSX.utils.book_append_sheet(wb, mirnaSheet, 'miRNA_Regulatory_Axis');

    const pathwaySheet = XLSX.utils.json_to_sheet(
      result.enrichmentTerms.map((t) => ({
        Database: t.source,
        Term_ID: t.termId,
        Term_Name: t.termName,
        NES: t.nes ?? '',
        P_Value: t.pValue,
        BH_FDR: t.fdr,
        Overlap_Count: t.intersectionSize,
        Background_Universe: t.backgroundSize,
        Genes: t.genes.join(', '),
      }))
    );
    XLSX.utils.book_append_sheet(wb, pathwaySheet, 'Pathway_Enrichment');

    const survSheet = XLSX.utils.json_to_sheet(
      result.survivalResults.map((s) => ({
        Cohort: s.cohort,
        Endpoint: s.endpoint,
        Patients_N: s.nPatients,
        Events: s.events,
        Stratification: s.stratification,
        Cutoff_Value: s.cutoffValue,
        LogRank_P: s.logRankP,
        BH_FDR: s.fdr,
        Uni_Cox_HR: s.hrUni,
        Uni_Cox_CI95: `${s.hrUniCiLow}-${s.hrUniCiHigh}`,
        Multi_Cox_HR: s.coxMultiHr,
        Multi_Cox_CI95: `${s.coxMultiCiLow}-${s.coxMultiCiHigh}`,
        Multi_Cox_P: s.coxMultiP,
        PH_Assumption_coxzph_P: s.phAssumptionP,
        ROC_AUC_1yr: s.rocAuc1y,
        ROC_AUC_3yr: s.rocAuc3y,
        ROC_AUC_5yr: s.rocAuc5y,
      }))
    );
    XLSX.utils.book_append_sheet(wb, survSheet, 'Survival_Cox_PH');

    const immuneSheet = XLSX.utils.json_to_sheet(
      result.immuneResults.map((im) => ({
        Marker: im.marker,
        Category: im.category,
        Cohort: im.cohort,
        Samples_N: im.nSamples,
        Correlation_r: im.r,
        P_Value: im.pValue,
        BH_FDR: im.fdr,
        Biological_Role: im.biologicalRole,
      }))
    );
    XLSX.utils.book_append_sheet(wb, immuneSheet, 'Immune_Checkpoints');

    const multiOmicsSheet = XLSX.utils.json_to_sheet(
      result.multiOmicsContext.cnvDistribution.map((c) => ({
        Gene: result.multiOmicsContext.gene,
        Study_ID: result.multiOmicsContext.studyId,
        Mutation_Freq_Pct: result.multiOmicsContext.mutationFrequencyPct,
        CNV_Category: c.category,
        Samples_N: c.n,
        Median_Expr: c.medianExpr,
        CNV_Spearman_R: result.multiOmicsContext.cnvSpearmanR,
        CNV_Spearman_P: result.multiOmicsContext.cnvSpearmanP,
      }))
    );
    XLSX.utils.book_append_sheet(wb, multiOmicsSheet, 'MultiOmics_cBioPortal');

    const mlSheet = XLSX.utils.json_to_sheet(
      result.mlResult.featureImportances.map((f) => ({
        Cohort: result.mlResult.cohort,
        Model: result.mlResult.modelName,
        Task: result.mlResult.taskType,
        Feature: f.feature,
        Importance: f.importance,
        Direction: f.direction,
        CV_ROC_AUC: result.mlResult.metrics.rocAuc ?? '',
        CV_R2: result.mlResult.metrics.r2 ?? '',
      }))
    );
    XLSX.utils.book_append_sheet(wb, mlSheet, 'ML_Validation');

    const qcSheet = XLSX.utils.json_to_sheet([
      { Metric: 'Query Target', Value: result.geneMeta.symbol },
      { Metric: 'Ensembl ID', Value: result.geneMeta.ensemblId },
      { Metric: 'Raw Samples Evaluated', Value: qc.rawSamplesCount },
      { Metric: 'Primary Tumor (-01)', Value: qc.primaryTumor01Count },
      { Metric: 'Matched/GTEx Normals', Value: qc.matchedNormal11Count },
      { Metric: 'Metastatic (-06) Excluded', Value: qc.metastatic06Excluded },
      { Metric: 'Duplicate Patient Samples Removed', Value: qc.duplicatesRemoved },
      { Metric: 'Deduplicated Patients Analyzed', Value: qc.deduplicatedPatientsCount },
      { Metric: 'ORA Background Universe Size', Value: qc.backgroundUniverseSize },
      { Metric: 'Methods Paragraph', Value: qc.methodsSnippet },
    ]);
    XLSX.utils.book_append_sheet(wb, qcSheet, 'QC_And_Methods');

    XLSX.writeFile(wb, `OncoAxis_${result.geneMeta.symbol}_PanCancer_Report.xlsx`);
  };

  const downloadCsvSummary = () => {
    const header = [
      'Cohort',
      'Cancer_Name',
      'nTumor',
      'nNormal',
      'Normal_Source',
      'log2FC',
      'Wilcoxon_P',
      'DE_BH_FDR',
      'Survival_Endpoint',
      'LogRank_P',
      'Multi_Cox_HR',
      'cox_zph_P',
      'ROC_AUC_3yr',
    ];
    const rows = result.deResults.map((d) => {
      const s = result.survivalResults.find((sv) => sv.cohort === d.cohort);
      return [
        d.cohort,
        `"${d.cancerName}"`,
        d.nTumor,
        d.nNormal,
        `"${d.normalSource}"`,
        d.log2FC,
        d.wilcoxonP.toExponential(3),
        d.fdr.toExponential(3),
        s?.endpoint ?? '',
        s ? s.logRankP.toExponential(3) : '',
        s ? s.coxMultiHr : '',
        s ? s.phAssumptionP : '',
        s ? s.rocAuc3y : '',
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OncoAxis_${result.geneMeta.symbol}_Summary_Bundle.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyMethods = async () => {
    try {
      await navigator.clipboard.writeText(`${qc.methodsSnippet}\n\nReferences:\n${qc.citations.join('\n')}`);
      setCopiedMethods(true);
      setTimeout(() => setCopiedMethods(false), 2000);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div className="space-y-5">
      {/* Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div>
          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Reproducible Publication Export Bundle
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Multi-sheet Excel workbook containing Differential Expression, miRNA-mRNA Axis, Pathway Enrichment, Cox PH Survival, ML Validation, and QC Audit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={downloadExcelWorkbook}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Complete Report (.xlsx)
          </button>
          <button
            type="button"
            onClick={downloadCsvSummary}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            Export Summary CSV
          </button>
        </div>
      </div>

      {/* Barcode & Deduplication Audit */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
          <div className="text-xs uppercase tracking-wider text-slate-400">Primary Tumors (-01)</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {qc.primaryTumor01Count.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">1 sample per 12-char patient ID</div>
        </div>
        <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
          <div className="text-xs uppercase tracking-wider text-slate-400">Normal Controls (-11/GTEx)</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {qc.matchedNormal11Count.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            GTEx cohorts: {qc.gtexFallbackCohorts.length > 0 ? qc.gtexFallbackCohorts.join(', ') : 'None'}
          </div>
        </div>
        <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
          <div className="text-xs uppercase tracking-wider text-slate-400">Metastatic (-06) Excluded</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {qc.metastatic06Excluded.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Never pooled with normals</div>
        </div>
        <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
          <div className="text-xs uppercase tracking-wider text-slate-400">Duplicates Removed</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {qc.duplicatesRemoved.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Compute time: {qc.executionTimeMs} ms</div>
        </div>
      </div>

      {/* Live API & Engine Provenance */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            External API & Statistical Engine Provenance
          </h4>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {qc.liveApisAttempted.map((api) => (
            <div key={api.service} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{api.service}</span>
                <span className="text-slate-400 mx-2">·</span>
                <span className="text-slate-600 dark:text-slate-400">{api.detail}</span>
              </div>
              <span
                className={`font-mono font-medium ${
                  api.status === 'Connected'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : api.status === 'Custom Upload'
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-500'
                }`}
              >
                {api.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Methods & Citation Snippets */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Methods & Citation Snippets (Auto-Generated from Run Parameters)
          </h4>
          <button
            type="button"
            onClick={copyMethods}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-200 cursor-pointer"
          >
            {copiedMethods ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedMethods ? 'Copied' : 'Copy Methods & Citations'}
          </button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 font-sans">
            {qc.methodsSnippet}
          </p>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Reference Databases & Methodological Citations
            </div>
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {qc.citations.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
