// Pure, peer-review-grade statistical functions in TypeScript with NaN/Inf/zero-variance hardening

export interface ParsedTcgaBarcode {
  raw: string;
  patientId: string; // First 12 chars: TCGA-XX-XXXX
  sampleTypeCode: '01' | '11' | '06' | 'other';
  sampleCategory: 'Primary Solid Tumor' | 'Solid Tissue Normal' | 'Metastatic' | 'Other';
}

export function parseTcgaBarcode(barcode: string): ParsedTcgaBarcode {
  const clean = (barcode || '').trim().toUpperCase();
  const parts = clean.split('-');
  if (parts.length >= 4 && parts[0] === 'TCGA') {
    const patientId = parts.slice(0, 3).join('-');
    const codeMatch = parts[3].match(/^(\d{2})/);
    const code = codeMatch ? codeMatch[1] : '01';
    if (code === '01') {
      return { raw: clean, patientId, sampleTypeCode: '01', sampleCategory: 'Primary Solid Tumor' };
    }
    if (code === '11') {
      return { raw: clean, patientId, sampleTypeCode: '11', sampleCategory: 'Solid Tissue Normal' };
    }
    if (code === '06') {
      return { raw: clean, patientId, sampleTypeCode: '06', sampleCategory: 'Metastatic' };
    }
    return { raw: clean, patientId, sampleTypeCode: 'other', sampleCategory: 'Other' };
  }
  return {
    raw: clean,
    patientId: clean.slice(0, 12),
    sampleTypeCode: '01',
    sampleCategory: 'Primary Solid Tumor',
  };
}

export function deduplicateSamplesByPatient<T extends { sampleId: string }>(
  samples: T[],
  allowedCode: '01' | '11' = '01'
): {
  kept: T[];
  duplicatesRemoved: number;
  metastaticExcluded: number;
} {
  const seen = new Set<string>();
  const kept: T[] = [];
  let duplicatesRemoved = 0;
  let metastaticExcluded = 0;

  for (const s of samples) {
    const parsed = parseTcgaBarcode(s.sampleId);
    if (parsed.sampleTypeCode === '06') {
      metastaticExcluded++;
      continue;
    }
    if (parsed.sampleTypeCode !== allowedCode) {
      continue;
    }
    if (seen.has(parsed.patientId)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(parsed.patientId);
    kept.push(s);
  }

  return { kept, duplicatesRemoved, metastaticExcluded };
}

export function sanitizeFiniteNumbers(arr: number[]): number[] {
  return arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
}

export function sanitizePairedVectors(x: number[], y: number[]): { xClean: number[]; yClean: number[] } {
  const n = Math.min(x.length, y.length);
  const xClean: number[] = [];
  const yClean: number[] = [];
  for (let i = 0; i < n; i++) {
    if (
      typeof x[i] === 'number' &&
      typeof y[i] === 'number' &&
      Number.isFinite(x[i]) &&
      Number.isFinite(y[i])
    ) {
      xClean.push(x[i]);
      yClean.push(y[i]);
    }
  }
  return { xClean, yClean };
}

export function mean(arr: number[]): number {
  const clean = sanitizeFiniteNumbers(arr);
  if (clean.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < clean.length; i++) s += clean[i];
  return s / clean.length;
}

export function variance(arr: number[], ddof = 1): number {
  const clean = sanitizeFiniteNumbers(arr);
  if (clean.length <= ddof) return 1e-6;
  const m = mean(clean);
  let s = 0;
  for (let i = 0; i < clean.length; i++) {
    const d = clean[i] - m;
    s += d * d;
  }
  return Math.max(s / (clean.length - ddof), 1e-8);
}

export function stdDev(arr: number[]): number {
  return Math.sqrt(variance(arr, 1));
}

export function median(arr: number[]): number {
  const clean = sanitizeFiniteNumbers(arr);
  if (clean.length === 0) return 0;
  const sorted = [...clean].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function quantile(arr: number[], q: number): number {
  const clean = sanitizeFiniteNumbers(arr);
  if (clean.length === 0) return 0;
  const sorted = [...clean].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function erf(x: number): number {
  if (!Number.isFinite(x)) return x > 0 ? 1 : -1;
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export function logGamma(z: number): number {
  const c = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  let x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    ser += c[j] / ++y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betacf(a: number, b: number, x: number): number {
  const MAXIT = 120;
  const EPS = 3e-7;
  const FPMIN = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

export function regularizedIncompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function studentTPValue(tStat: number, df: number): number {
  if (df <= 0 || !Number.isFinite(tStat)) return 1;
  const x = df / (df + tStat * tStat);
  return Math.min(1, Math.max(1e-300, regularizedIncompleteBeta(df / 2, 0.5, x)));
}

export function chiSquare1PValue(chi2: number): number {
  if (!Number.isFinite(chi2) || chi2 <= 0) return 1;
  const z = Math.sqrt(chi2);
  return Math.min(1, Math.max(1e-300, 2 * (1 - normalCdf(z))));
}

export function rankArray(values: number[]): { ranks: number[]; tieSum: number } {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let tieSum = 0;
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    const t = j - i + 1;
    if (t > 1) {
      tieSum += t * t * t - t;
    }
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return { ranks, tieSum };
}

export function wilcoxonRankSum(groupA: number[], groupB: number[]): { uStat: number; z: number; pValue: number } {
  const cleanA = sanitizeFiniteNumbers(groupA);
  const cleanB = sanitizeFiniteNumbers(groupB);
  const n1 = cleanA.length;
  const n2 = cleanB.length;
  if (n1 === 0 || n2 === 0) return { uStat: 0, z: 0, pValue: 1 };

  const combined = [...cleanA, ...cleanB];
  const { ranks, tieSum } = rankArray(combined);
  let r1 = 0;
  for (let i = 0; i < n1; i++) r1 += ranks[i];
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const uStat = Math.min(u1, u2);

  const N = n1 + n2;
  const meanU = (n1 * n2) / 2;
  const varU = ((n1 * n2) / 12) * (N + 1 - tieSum / (N * (N - 1) || 1));
  if (varU <= 1e-12) return { uStat, z: 0, pValue: 1 };
  const sdU = Math.sqrt(varU);
  const z = (u1 - meanU) / sdU;
  const pValue = Math.min(1, Math.max(1e-300, 2 * (1 - normalCdf(Math.abs(z)))));
  return { uStat, z, pValue };
}

export function moderatedDifferentialTest(
  tumorLog2: number[],
  normalLog2: number[],
  priorVariance = 0.35,
  priorDf = 4.0
): {
  log2FC: number;
  ci95Low: number;
  ci95High: number;
  moderatedT: number;
  pValue: number;
} {
  const cleanT = sanitizeFiniteNumbers(tumorLog2);
  const cleanN = sanitizeFiniteNumbers(normalLog2);
  const nT = cleanT.length;
  const nN = cleanN.length;
  if (nT < 2 || nN < 2) {
    return { log2FC: 0, ci95Low: 0, ci95High: 0, moderatedT: 0, pValue: 1 };
  }

  const mT = mean(cleanT);
  const mN = mean(cleanN);
  const log2FC = mT - mN;

  const vT = variance(cleanT, 1);
  const vN = variance(cleanN, 1);
  const dfSample = nT + nN - 2;
  const pooledVar = ((nT - 1) * vT + (nN - 1) * vN) / dfSample;

  const postVar = (dfSample * pooledVar + priorDf * priorVariance) / (dfSample + priorDf);
  const totalDf = dfSample + priorDf;

  const se = Math.sqrt(postVar * (1 / nT + 1 / nN));
  const moderatedT = log2FC / Math.max(se, 1e-9);
  const pValue = studentTPValue(moderatedT, totalDf);

  const tCrit = totalDf > 30 ? 1.96 : 2.04;
  return {
    log2FC,
    ci95Low: log2FC - tCrit * se,
    ci95High: log2FC + tCrit * se,
    moderatedT,
    pValue,
  };
}

export function adjustBenjaminiHochberg(pValues: number[]): number[] {
  const m = pValues.length;
  if (m === 0) return [];
  const indexed = pValues
    .map((p, idx) => ({ p: Number.isFinite(p) && p >= 0 ? Math.min(1, p) : 1, idx }))
    .sort((a, b) => a.p - b.p);
  const adjusted = new Array<number>(m);
  let minSoFar = 1;
  for (let i = m - 1; i >= 0; i--) {
    const rawAdj = (indexed[i].p * m) / (i + 1);
    minSoFar = Math.min(minSoFar, rawAdj);
    adjusted[indexed[i].idx] = Math.min(1, Math.max(0, minSoFar));
  }
  return adjusted;
}

export function pearsonCorrelation(x: number[], y: number[]): { r: number; pValue: number } {
  const { xClean, yClean } = sanitizePairedVectors(x, y);
  const n = xClean.length;
  if (n < 4) return { r: 0, pValue: 1 };
  const mx = mean(xClean);
  const my = mean(yClean);
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xClean[i] - mx;
    const dy = yClean[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  if (!Number.isFinite(denom) || denom < 1e-12) return { r: 0, pValue: 1 };
  const r = Math.max(-0.9999, Math.min(0.9999, num / denom));
  const tStat = r * Math.sqrt((n - 2) / Math.max(1 - r * r, 1e-12));
  const pValue = studentTPValue(tStat, n - 2);
  return { r, pValue };
}

export function spearmanCorrelation(x: number[], y: number[]): { r: number; pValue: number } {
  const { xClean, yClean } = sanitizePairedVectors(x, y);
  const n = xClean.length;
  if (n < 4) return { r: 0, pValue: 1 };
  const rx = rankArray(xClean).ranks;
  const ry = rankArray(yClean).ranks;
  return pearsonCorrelation(rx, ry);
}
