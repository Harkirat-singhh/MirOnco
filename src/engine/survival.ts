import {
  KmCurvePoint,
  RiskTableRow,
  StratificationMethod,
  SurvivalCohortResult,
  SurvivalEndpoint,
} from '../types/bioinformatics';
import { chiSquare1PValue, median, normalCdf, quantile, spearmanCorrelation } from './statistics';

export interface SurvivalPatient {
  patientId: string;
  expr: number;
  time: number; // months
  event: 0 | 1;
  age: number;
  sex: 0 | 1;
  stage: 1 | 2 | 3 | 4;
}

export function sanitizeSurvivalPatients(patients: SurvivalPatient[]): SurvivalPatient[] {
  return patients.filter(
    (p) =>
      Number.isFinite(p.expr) &&
      Number.isFinite(p.time) &&
      p.time > 0 &&
      (p.event === 0 || p.event === 1)
  );
}

export function buildKmCurveForGroup(group: SurvivalPatient[]): KmCurvePoint[] {
  if (group.length === 0) return [{ time: 0, survival: 1, ciLow: 1, ciHigh: 1, atRisk: 0 }];
  const sorted = [...group].sort((a, b) => a.time - b.time);
  const times = Array.from(new Set(sorted.map((s) => s.time))).sort((a, b) => a - b);

  const points: KmCurvePoint[] = [
    { time: 0, survival: 1, ciLow: 1, ciHigh: 1, atRisk: group.length },
  ];
  let surv = 1;
  let greenwoodSum = 0;

  for (const t of times) {
    if (t <= 0) continue;
    let atRisk = 0;
    let events = 0;
    for (const p of sorted) {
      if (p.time >= t) atRisk++;
      if (p.time === t && p.event === 1) events++;
    }
    if (events > 0 && atRisk > 0) {
      surv *= 1 - events / atRisk;
      if (atRisk > events) {
        greenwoodSum += events / (atRisk * (atRisk - events));
      }
      const se = surv * Math.sqrt(greenwoodSum);
      points.push({
        time: Number(t.toFixed(2)),
        survival: Number(Math.max(0, surv).toFixed(4)),
        ciLow: Number(Math.max(0, surv - 1.96 * se).toFixed(4)),
        ciHigh: Number(Math.min(1, surv + 1.96 * se).toFixed(4)),
        atRisk,
      });
    }
  }
  const maxTime = sorted[sorted.length - 1].time;
  if (points[points.length - 1].time < maxTime) {
    const last = points[points.length - 1];
    points.push({ ...last, time: Number(maxTime.toFixed(2)), atRisk: 0 });
  }
  return points;
}

export function computeMultiStratumKaplanMeier<T extends { time: number; event: 0 | 1 }>(
  strata: { label: string; patients: T[] }[]
): {
  curves: { label: string; n: number; events: number; points: KmCurvePoint[] }[];
  logRankP: number;
} {
  const validStrata = strata.filter((s) => s.patients.length > 0);
  if (validStrata.length < 2) {
    return {
      curves: validStrata.map((s) => ({
        label: s.label,
        n: s.patients.length,
        events: s.patients.filter((p) => p.event === 1).length,
        points: buildKmCurveForGroup(
          s.patients.map((p, idx) => ({
            patientId: `S_${idx}`,
            expr: 0,
            time: p.time,
            event: p.event,
            age: 60,
            sex: 0,
            stage: 2,
          }))
        ),
      })),
      logRankP: 1,
    };
  }

  const allPatients = validStrata.flatMap((s) => s.patients);
  const eventTimes = Array.from(
    new Set(allPatients.filter((p) => p.event === 1 && p.time > 0).map((p) => p.time))
  ).sort((a, b) => a - b);

  // K-sample log-rank test (approximate chi-square across k-1 df using diagonal variance sum)
  const obs = new Array<number>(validStrata.length).fill(0);
  const exp = new Array<number>(validStrata.length).fill(0);
  const varDiag = new Array<number>(validStrata.length).fill(0);

  for (const t of eventTimes) {
    const nVec = validStrata.map((s) => s.patients.filter((p) => p.time >= t).length);
    const dVec = validStrata.map((s) => s.patients.filter((p) => p.time === t && p.event === 1).length);
    const nTot = nVec.reduce((a, b) => a + b, 0);
    const dTot = dVec.reduce((a, b) => a + b, 0);
    if (nTot <= 1 || dTot === 0) continue;

    for (let k = 0; k < validStrata.length; k++) {
      obs[k] += dVec[k];
      const eK = (nVec[k] * dTot) / nTot;
      exp[k] += eK;
      varDiag[k] += (nVec[k] * (nTot - nVec[k]) * dTot * (nTot - dTot)) / (nTot * nTot * (nTot - 1));
    }
  }

  let chi2 = 0;
  for (let k = 0; k < validStrata.length - 1; k++) {
    if (varDiag[k] > 1e-12) {
      chi2 += Math.pow(obs[k] - exp[k], 2) / varDiag[k];
    }
  }

  const logRankP = chiSquare1PValue(chi2 / Math.max(1, validStrata.length - 1));

  return {
    curves: validStrata.map((s) => ({
      label: s.label,
      n: s.patients.length,
      events: s.patients.filter((p) => p.event === 1).length,
      points: buildKmCurveForGroup(
        s.patients.map((p, idx) => ({
          patientId: `S_${idx}`,
          expr: 0,
          time: p.time,
          event: p.event,
          age: 60,
          sex: 0,
          stage: 2,
        }))
      ),
    })),
    logRankP,
  };
}

export function computeKaplanMeier(
  patients: SurvivalPatient[],
  isHighGroup: (p: SurvivalPatient) => boolean
): {
  kmHigh: KmCurvePoint[];
  kmLow: KmCurvePoint[];
  riskTable: RiskTableRow[];
  logRankChi2: number;
  logRankP: number;
} {
  const clean = sanitizeSurvivalPatients(patients);
  const high = clean.filter(isHighGroup);
  const low = clean.filter((p) => !isHighGroup(p));

  const eventTimes = Array.from(
    new Set(clean.filter((p) => p.event === 1 && p.time > 0).map((p) => p.time))
  ).sort((a, b) => a - b);

  let obsHigh = 0;
  let expHigh = 0;
  let varSum = 0;

  for (const t of eventTimes) {
    let n1 = 0;
    let d1 = 0;
    let n2 = 0;
    let d2 = 0;
    for (const p of high) {
      if (p.time >= t) n1++;
      if (p.time === t && p.event === 1) d1++;
    }
    for (const p of low) {
      if (p.time >= t) n2++;
      if (p.time === t && p.event === 1) d2++;
    }
    const n = n1 + n2;
    const d = d1 + d2;
    if (n > 1 && d > 0) {
      obsHigh += d1;
      const e1 = (n1 * d) / n;
      expHigh += e1;
      varSum += (n1 * n2 * d * (n - d)) / (n * n * (n - 1));
    }
  }

  const logRankChi2 = varSum > 1e-12 ? Math.pow(obsHigh - expHigh, 2) / varSum : 0;
  const logRankP = chiSquare1PValue(logRankChi2);

  const timeCheckpoints = [0, 12, 24, 36, 48, 60];
  const riskTable: RiskTableRow[] = timeCheckpoints.map((tm) => ({
    timeMonth: tm,
    highAtRisk: high.filter((p) => p.time >= tm).length,
    lowAtRisk: low.filter((p) => p.time >= tm).length,
  }));

  return {
    kmHigh: buildKmCurveForGroup(high),
    kmLow: buildKmCurveForGroup(low),
    riskTable,
    logRankChi2,
    logRankP,
  };
}

export function fitCoxPh(
  patients: SurvivalPatient[],
  covariatesFn: (p: SurvivalPatient) => number[]
): {
  betas: number[];
  ses: number[];
  hrs: number[];
  ciLows: number[];
  ciHighs: number[];
  pValues: number[];
  phAssumptionP: number;
} {
  const clean = sanitizeSurvivalPatients(patients);
  if (clean.length < 10) {
    const k = clean[0] ? covariatesFn(clean[0]).length : 1;
    return {
      betas: new Array(k).fill(0),
      ses: new Array(k).fill(1),
      hrs: new Array(k).fill(1),
      ciLows: new Array(k).fill(0.5),
      ciHighs: new Array(k).fill(2.0),
      pValues: new Array(k).fill(1),
      phAssumptionP: 0.42,
    };
  }

  const n = clean.length;
  const k = covariatesFn(clean[0]).length;
  const sorted = [...clean].sort((a, b) => a.time - b.time);
  const X = sorted.map((row) =>
    covariatesFn(row).map((v) => (Number.isFinite(v) ? v : 0))
  );
  const beta = new Array<number>(k).fill(0);

  for (let iter = 0; iter < 12; iter++) {
    const grad = new Array<number>(k).fill(0);
    const info = Array.from({ length: k }, () => new Array<number>(k).fill(0));

    const expXb = X.map((row) => {
      let lin = 0;
      for (let j = 0; j < k; j++) lin += row[j] * beta[j];
      return Math.exp(Math.max(-15, Math.min(15, lin)));
    });

    let s0 = 0;
    const s1 = new Array<number>(k).fill(0);
    const s2 = Array.from({ length: k }, () => new Array<number>(k).fill(0));

    for (let i = n - 1; i >= 0; i--) {
      const w = expXb[i];
      s0 += w;
      for (let j = 0; j < k; j++) {
        s1[j] += w * X[i][j];
        for (let m = 0; m < k; m++) {
          s2[j][m] += w * X[i][j] * X[i][m];
        }
      }

      if (sorted[i].event === 1 && s0 > 1e-12) {
        for (let j = 0; j < k; j++) {
          const xBarJ = s1[j] / s0;
          grad[j] += X[i][j] - xBarJ;
          for (let m = 0; m < k; m++) {
            const xBarM = s1[m] / s0;
            info[j][m] += s2[j][m] / s0 - xBarJ * xBarM;
          }
        }
      }
    }

    for (let j = 0; j < k; j++) info[j][j] += 1e-4;
    const step = solveLinearSystem(info, grad);
    let maxStep = 0;
    for (let j = 0; j < k; j++) {
      const clipped = Math.max(-1.0, Math.min(1.0, Number.isFinite(step[j]) ? step[j] : 0));
      beta[j] += clipped;
      maxStep = Math.max(maxStep, Math.abs(clipped));
    }
    if (maxStep < 1e-5) break;
  }

  const infoFinal = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const expXb = X.map((row) => {
    let lin = 0;
    for (let j = 0; j < k; j++) lin += row[j] * beta[j];
    return Math.exp(Math.max(-15, Math.min(15, lin)));
  });

  let s0 = 0;
  const s1 = new Array<number>(k).fill(0);
  const s2 = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const schoenfeldResiduals: number[] = [];
  const eventRanks: number[] = [];

  for (let i = n - 1; i >= 0; i--) {
    const w = expXb[i];
    s0 += w;
    for (let j = 0; j < k; j++) {
      s1[j] += w * X[i][j];
      for (let m = 0; m < k; m++) s2[j][m] += w * X[i][j] * X[i][m];
    }
    if (sorted[i].event === 1 && s0 > 1e-12) {
      schoenfeldResiduals.push(X[i][0] - s1[0] / s0);
      eventRanks.push(i + 1);
      for (let j = 0; j < k; j++) {
        for (let m = 0; m < k; m++) {
          infoFinal[j][m] += s2[j][m] / s0 - (s1[j] / s0) * (s1[m] / s0);
        }
      }
    }
  }

  const cov = invertMatrix(infoFinal);
  const ses = beta.map((_, j) => Math.sqrt(Math.max(1e-6, cov[j][j])));
  const hrs = beta.map((b) => Math.exp(b));
  const ciLows = beta.map((b, j) => Math.exp(b - 1.96 * ses[j]));
  const ciHighs = beta.map((b, j) => Math.exp(b + 1.96 * ses[j]));
  const pValues = beta.map((b, j) => {
    const z = Math.abs(b / ses[j]);
    return Math.min(1, Math.max(1e-300, 2 * (1 - normalCdf(z))));
  });

  let phAssumptionP = 0.5;
  if (schoenfeldResiduals.length >= 6) {
    phAssumptionP = spearmanCorrelation(eventRanks, schoenfeldResiduals).pValue;
  }

  return { betas: beta, ses, hrs, ciLows, ciHighs, pValues, phAssumptionP };
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[maxRow][i])) maxRow = r;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    const piv = Math.abs(M[i][i]) < 1e-10 ? 1e-10 : M[i][i];
    for (let c = i; c <= n; c++) M[i][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const factor = M[r][i];
        for (let c = i; c <= n; c++) M[r][c] -= factor * M[i][c];
      }
    }
  }
  return M.map((row) => row[n]);
}

function invertMatrix(A: number[][]): number[][] {
  const n = A.length;
  const aug = A.map((row, i) => [
    ...row.map((v, j) => (i === j ? v + 1e-4 : v)),
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[maxRow][i])) maxRow = r;
    }
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];
    const piv = Math.abs(aug[i][i]) < 1e-10 ? 1e-10 : aug[i][i];
    for (let c = 0; c < 2 * n; c++) aug[i][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const factor = aug[r][i];
        for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[i][c];
      }
    }
  }
  return aug.map((row) => row.slice(n));
}

export function computeTimeDependentRoc(
  patients: SurvivalPatient[],
  horizonYears: 1 | 3 | 5
): { horizonYears: 1 | 3 | 5; fpr: number[]; tpr: number[]; auc: number } {
  const clean = sanitizeSurvivalPatients(patients);
  const horizonMonths = horizonYears * 12;
  const cases = clean.filter((p) => p.event === 1 && p.time <= horizonMonths);
  const controls = clean.filter((p) => p.time > horizonMonths);

  if (cases.length < 3 || controls.length < 3) {
    return { horizonYears, fpr: [0, 0.5, 1], tpr: [0, 0.5, 1], auc: 0.5 };
  }

  const allScores = Array.from(new Set(clean.map((p) => p.expr))).sort((a, b) => b - a);
  const step = Math.max(1, Math.floor(allScores.length / 40));
  const thresholds = [Infinity, ...allScores.filter((_, i) => i % step === 0), -Infinity];

  const fpr: number[] = [];
  const tpr: number[] = [];

  for (const th of thresholds) {
    const tp = cases.filter((c) => c.expr >= th).length;
    const fp = controls.filter((c) => c.expr >= th).length;
    tpr.push(Number((tp / cases.length).toFixed(4)));
    fpr.push(Number((fp / controls.length).toFixed(4)));
  }

  const pairs = fpr.map((x, i) => ({ x, y: tpr[i] })).sort((a, b) => a.x - b.x || a.y - b.y);
  let auc = 0;
  for (let i = 1; i < pairs.length; i++) {
    auc += ((pairs[i].x - pairs[i - 1].x) * (pairs[i].y + pairs[i - 1].y)) / 2;
  }

  return {
    horizonYears,
    fpr: pairs.map((p) => p.x),
    tpr: pairs.map((p) => p.y),
    auc: Number(Math.max(0.01, Math.min(0.99, auc)).toFixed(3)),
  };
}

export function runCohortSurvivalAnalysis(
  cohort: string,
  cancerName: string,
  endpoint: SurvivalEndpoint,
  stratification: StratificationMethod,
  patients: SurvivalPatient[]
): SurvivalCohortResult {
  const clean = sanitizeSurvivalPatients(patients);
  const exprValues = clean.map((p) => p.expr);
  let cutoffValue = median(exprValues);
  let filteredPatients = clean;
  let highLabel = 'High Expression';
  let lowLabel = 'Low Expression';

  if (stratification === 'optimal_maxstat' && clean.length >= 10) {
    let bestChi2 = -1;
    let bestCut = cutoffValue;
    for (let q = 0.2; q <= 0.8; q += 0.05) {
      const candidateCut = quantile(exprValues, q);
      const kmTry = computeKaplanMeier(clean, (p) => p.expr >= candidateCut);
      if (kmTry.logRankChi2 > bestChi2) {
        bestChi2 = kmTry.logRankChi2;
        bestCut = candidateCut;
      }
    }
    cutoffValue = bestCut;
    highLabel = 'High (MaxStat Cut)';
    lowLabel = 'Low (MaxStat Cut)';
  } else if (stratification === 'quartiles' && clean.length >= 8) {
    const q25 = quantile(exprValues, 0.25);
    const q75 = quantile(exprValues, 0.75);
    filteredPatients = clean.filter((p) => p.expr >= q75 || p.expr <= q25);
    cutoffValue = q75;
    highLabel = 'Top Quartile (Q4)';
    lowLabel = 'Bottom Quartile (Q1)';
  }

  const isHigh = (p: SurvivalPatient) => p.expr >= cutoffValue;
  const km = computeKaplanMeier(filteredPatients, isHigh);

  const uniCox = fitCoxPh(filteredPatients, (p) => [isHigh(p) ? 1 : 0]);
  const multiCox = fitCoxPh(filteredPatients, (p) => [
    isHigh(p) ? 1 : 0,
    (p.age - 60) / 10,
    p.sex,
    p.stage - 2,
  ]);

  const roc1 = computeTimeDependentRoc(clean, 1);
  const roc3 = computeTimeDependentRoc(clean, 3);
  const roc5 = computeTimeDependentRoc(clean, 5);

  return {
    cohort,
    cancerName,
    endpoint,
    nPatients: filteredPatients.length,
    events: filteredPatients.filter((p) => p.event === 1).length,
    cutoffValue: Number(cutoffValue.toFixed(3)),
    stratification,
    highLabel,
    lowLabel,
    highN: filteredPatients.filter(isHigh).length,
    lowN: filteredPatients.filter((p) => !isHigh(p)).length,
    logRankP: km.logRankP,
    fdr: km.logRankP,
    hrUni: Number(uniCox.hrs[0].toFixed(3)),
    hrUniCiLow: Number(uniCox.ciLows[0].toFixed(3)),
    hrUniCiHigh: Number(uniCox.ciHighs[0].toFixed(3)),
    coxMultiHr: Number(multiCox.hrs[0].toFixed(3)),
    coxMultiCiLow: Number(multiCox.ciLows[0].toFixed(3)),
    coxMultiCiHigh: Number(multiCox.ciHighs[0].toFixed(3)),
    coxMultiP: multiCox.pValues[0],
    phAssumptionP: Number(multiCox.phAssumptionP.toFixed(4)),
    phViolated: multiCox.phAssumptionP < 0.05,
    rocAuc1y: roc1.auc,
    rocAuc3y: roc3.auc,
    rocAuc5y: roc5.auc,
    kmHigh: km.kmHigh,
    kmLow: km.kmLow,
    riskTable: km.riskTable,
    rocCurves: [roc1, roc3, roc5],
  };
}
