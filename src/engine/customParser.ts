import { CustomSampleRow } from '../types/bioinformatics';
import { parseTcgaBarcode } from './statistics';

export const SAMPLE_CUSTOM_CSV = [
  'sample_id,cohort,expression,hsa-miR-122-5p,hsa-miR-29a-3p,HSPE1,HSPA9,TRAP1,os_time,os_event,age,sex,stage',
  'TCGA-A1-A0SD-01A,BRCA,11.42,3.15,5.81,10.95,10.21,9.84,48.2,0,54,0,2',
  'TCGA-A1-A0SE-01A,BRCA,12.18,2.44,4.92,11.50,10.88,10.12,26.5,1,61,0,3',
  'TCGA-A1-A0SF-01A,BRCA,10.31,4.62,6.44,9.85,9.41,8.92,72.1,0,47,0,1',
  'TCGA-A1-A0SG-01A,BRCA,12.64,2.10,4.55,11.98,11.14,10.45,19.4,1,68,0,3',
  'TCGA-A1-A0SH-01A,BRCA,11.05,3.88,5.94,10.41,9.95,9.30,58.0,0,51,0,2',
  'TCGA-A1-A0SI-01A,BRCA,11.88,2.75,5.10,11.30,10.65,9.98,31.2,1,63,0,3',
  'TCGA-A1-A0SJ-01A,BRCA,10.65,4.11,6.21,10.15,9.62,9.05,66.4,0,49,0,2',
  'TCGA-A1-A0SK-01A,BRCA,12.91,1.95,4.12,12.22,11.40,10.72,14.8,1,71,0,4',
  'TCGA-A1-A0SL-01A,BRCA,10.89,3.92,6.05,10.35,9.80,9.20,61.3,0,55,0,2',
  'TCGA-A1-A0SM-01A,BRCA,11.74,2.94,5.21,11.12,10.50,9.79,34.7,1,59,0,3',
  'TCGA-A1-A0SN-01A,BRCA,10.44,4.51,6.38,9.92,9.48,8.98,74.5,0,44,0,1',
  'TCGA-A1-A0SO-01A,BRCA,12.35,2.22,4.74,11.68,10.95,10.22,22.9,1,66,0,3',
  'TCGA-A1-A0SD-11A,BRCA,9.65,5.84,7.41,9.12,8.95,8.40,48.2,0,54,0,2',
  'TCGA-A1-A0SE-11A,BRCA,9.81,5.60,7.22,9.34,9.05,8.55,26.5,1,61,0,3',
  'TCGA-A1-A0SF-11A,BRCA,9.42,6.12,7.65,8.98,8.74,8.22,72.1,0,47,0,1',
  'TCGA-A1-A0SG-11A,BRCA,9.95,5.42,7.10,9.44,9.12,8.61,19.4,1,68,0,3',
  'TCGA-A1-A0SH-11A,BRCA,9.55,5.95,7.48,9.05,8.88,8.35,58.0,0,51,0,2',
  'TCGA-A1-A0SI-11A,BRCA,9.72,5.70,7.31,9.20,8.98,8.48,31.2,1,63,0,3',
].join('\n');

export function parseCustomMatrixCsv(text: string): {
  rows: CustomSampleRow[];
  detectedFeatures: string[];
  detectedMirnas: string[];
  errors: string[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 4) {
    return { rows: [], detectedFeatures: [], detectedMirnas: [], errors: ['Uploaded file must contain header + at least 3 sample rows.'] };
  }

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const headers = lines[0].split(delimiter).map((h) => h.trim());
  const lowerHeaders = headers.map((h) => h.toLowerCase());

  const sampleCol = lowerHeaders.findIndex((h) => h === 'sample_id' || h === 'sample' || h === 'barcode');
  const cohortCol = lowerHeaders.findIndex((h) => h === 'cohort' || h === 'cancer' || h === 'cancer_type');
  const exprCol = lowerHeaders.findIndex((h) => h === 'expression' || h === 'expr' || h === 'target_expr');
  const osTimeCol = lowerHeaders.findIndex((h) => h === 'os_time' || h === 'time' || h === 'os.time');
  const osEventCol = lowerHeaders.findIndex((h) => h === 'os_event' || h === 'event' || h === 'os');
  const ageCol = lowerHeaders.findIndex((h) => h === 'age');
  const sexCol = lowerHeaders.findIndex((h) => h === 'sex' || h === 'gender');
  const stageCol = lowerHeaders.findIndex((h) => h === 'stage' || h === 'pathologic_stage');

  if (sampleCol === -1 || exprCol === -1) {
    return {
      rows: [],
      detectedFeatures: [],
      detectedMirnas: [],
      errors: ['Required columns missing: must include "sample_id" and "expression" (or download the CSV template).'],
    };
  }

  const reservedIndices = new Set(
    [sampleCol, cohortCol, exprCol, osTimeCol, osEventCol, ageCol, sexCol, stageCol].filter((i) => i >= 0)
  );
  const mirnaCols: { idx: number; name: string }[] = [];
  const geneCols: { idx: number; name: string }[] = [];

  headers.forEach((h, idx) => {
    if (!reservedIndices.has(idx)) {
      if (/^(hsa-)?(mir|let)-/i.test(h)) {
        mirnaCols.push({ idx, name: h });
      } else {
        geneCols.push({ idx, name: h });
      }
    }
  });

  const rows: CustomSampleRow[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = lines[r].split(delimiter).map((c) => c.trim());
    if (cols.length < 2) continue;
    const sampleId = cols[sampleCol];
    const parsed = parseTcgaBarcode(sampleId);
    const exprVal = Number(cols[exprCol]);
    if (!Number.isFinite(exprVal)) continue;

    const cohort = cohortCol >= 0 && cols[cohortCol] ? cols[cohortCol].toUpperCase() : 'CUSTOM';
    const osTime = osTimeCol >= 0 && Number.isFinite(Number(cols[osTimeCol])) ? Number(cols[osTimeCol]) : 36;
    const osEvent = osEventCol >= 0 && Number(cols[osEventCol]) === 1 ? 1 : 0;
    const age = ageCol >= 0 && Number.isFinite(Number(cols[ageCol])) ? Number(cols[ageCol]) : 58;
    const sex = sexCol >= 0 && Number(cols[sexCol]) === 1 ? 1 : 0;
    const rawStage = stageCol >= 0 ? Number(cols[stageCol]) : 2;
    const stage = ([1, 2, 3, 4].includes(rawStage) ? rawStage : 2) as 1 | 2 | 3 | 4;

    const mirnaValues: Record<string, number> = {};
    for (const mc of mirnaCols) {
      const v = Number(cols[mc.idx]);
      if (Number.isFinite(v)) mirnaValues[mc.name] = v;
    }

    const geneValues: Record<string, number> = {};
    for (const gc of geneCols) {
      const v = Number(cols[gc.idx]);
      if (Number.isFinite(v)) geneValues[gc.name] = v;
    }

    rows.push({
      sampleId,
      patientId: parsed.patientId,
      sampleTypeCode: parsed.sampleTypeCode === '11' ? '11' : parsed.sampleTypeCode === '06' ? '06' : '01',
      cohort,
      expression: exprVal,
      mirnaValues,
      geneValues,
      osTime,
      osEvent,
      dssTime: osTime * 1.02,
      dssEvent: osEvent,
      dfiTime: osTime * 0.85,
      dfiEvent: osEvent,
      pfiTime: osTime * 0.82,
      pfiEvent: osEvent,
      age,
      sex,
      stage,
    });
  }

  return {
    rows,
    detectedFeatures: geneCols.map((g) => g.name),
    detectedMirnas: mirnaCols.map((m) => m.name),
    errors: rows.length === 0 ? ['No valid numeric expression rows parsed.'] : [],
  };
}
