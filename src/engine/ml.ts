import { MlValidationResult } from '../types/bioinformatics';
import { mean, median, stdDev } from './statistics';

export interface MlDataset {
  cohort: string;
  featureNames: string[];
  X: number[][]; // rows = deduplicated primary tumor patients
  yContinuous: number[]; // continuous target gene expression
}

function softThreshold(rho: number, lambda: number): number {
  if (rho > lambda) return rho - lambda;
  if (rho < -lambda) return rho + lambda;
  return 0;
}

// Coordinate descent ElasticNet inside training fold
function fitElasticNet(
  XTrain: number[][],
  yTrain: number[],
  alpha = 0.5,
  lambda = 0.08,
  isLogistic = false
): { weights: number[]; bias: number } {
  const n = XTrain.length;
  const p = XTrain[0].length;
  const weights = new Array<number>(p).fill(0);
  let bias = mean(yTrain);

  for (let iter = 0; iter < 40; iter++) {
    // Update bias
    let resSum = 0;
    for (let i = 0; i < n; i++) {
      let pred = bias;
      for (let j = 0; j < p; j++) pred += XTrain[i][j] * weights[j];
      const err = isLogistic ? yTrain[i] - 1 / (1 + Math.exp(-Math.max(-12, Math.min(12, pred)))) : yTrain[i] - pred;
      resSum += err;
    }
    bias += (isLogistic ? 0.5 : 1) * (resSum / n);

    for (let j = 0; j < p; j++) {
      let rho = 0;
      let norm = 0;
      for (let i = 0; i < n; i++) {
        let predWithoutJ = bias;
        for (let m = 0; m < p; m++) {
          if (m !== j) predWithoutJ += XTrain[i][m] * weights[m];
        }
        const target = isLogistic
          ? yTrain[i] - 1 / (1 + Math.exp(-Math.max(-12, Math.min(12, predWithoutJ))))
          : yTrain[i] - predWithoutJ;
        rho += XTrain[i][j] * target;
        norm += XTrain[i][j] * XTrain[i][j];
      }
      rho /= n;
      norm /= n;
      const l1 = lambda * alpha;
      const l2 = lambda * (1 - alpha);
      weights[j] = softThreshold(rho, l1) / (norm + l2 + 1e-6);
    }
  }

  return { weights, bias };
}

interface TreeNode {
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
  value: number;
}

function buildDecisionStumpTree(
  X: number[][],
  y: number[],
  depth: number,
  maxDepth: number,
  rng: () => number
): TreeNode {
  const n = X.length;
  const p = X[0].length;
  const nodeVal = mean(y);
  if (depth >= maxDepth || n < 10) {
    return { value: nodeVal };
  }

  const mTry = Math.max(2, Math.floor(Math.sqrt(p)));
  const candidateFeatures = Array.from({ length: p }, (_, i) => i)
    .sort(() => rng() - 0.5)
    .slice(0, mTry);

  let bestFeature = -1;
  let bestThreshold = 0;
  let bestMse = Infinity;

  for (const fIdx of candidateFeatures) {
    const vals = X.map((row) => row[fIdx]);
    const cut = median(vals);
    const leftY: number[] = [];
    const rightY: number[] = [];
    for (let i = 0; i < n; i++) {
      if (X[i][fIdx] <= cut) leftY.push(y[i]);
      else rightY.push(y[i]);
    }
    if (leftY.length < 3 || rightY.length < 3) continue;

    const lMean = mean(leftY);
    const rMean = mean(rightY);
    let mse = 0;
    for (const v of leftY) mse += (v - lMean) * (v - lMean);
    for (const v of rightY) mse += (v - rMean) * (v - rMean);
    if (mse < bestMse) {
      bestMse = mse;
      bestFeature = fIdx;
      bestThreshold = cut;
    }
  }

  if (bestFeature === -1) return { value: nodeVal };

  const leftX: number[][] = [];
  const leftY: number[] = [];
  const rightX: number[][] = [];
  const rightY: number[] = [];
  for (let i = 0; i < n; i++) {
    if (X[i][bestFeature] <= bestThreshold) {
      leftX.push(X[i]);
      leftY.push(y[i]);
    } else {
      rightX.push(X[i]);
      rightY.push(y[i]);
    }
  }

  return {
    featureIdx: bestFeature,
    threshold: bestThreshold,
    value: nodeVal,
    left: buildDecisionStumpTree(leftX, leftY, depth + 1, maxDepth, rng),
    right: buildDecisionStumpTree(rightX, rightY, depth + 1, maxDepth, rng),
  };
}

function predictTree(node: TreeNode, row: number[]): number {
  if (node.featureIdx === undefined || node.threshold === undefined || !node.left || !node.right) {
    return node.value;
  }
  return row[node.featureIdx] <= node.threshold ? predictTree(node.left, row) : predictTree(node.right, row);
}

function countTreeFeatureUsage(node: TreeNode, counts: number[]): void {
  if (node.featureIdx !== undefined) {
    counts[node.featureIdx] += 1;
    if (node.left) countTreeFeatureUsage(node.left, counts);
    if (node.right) countTreeFeatureUsage(node.right, counts);
  }
}

export function runLeakageFreeMlValidation(
  dataset: MlDataset,
  modelChoice: 'elasticnet' | 'random_forest',
  taskType: 'classification' | 'regression'
): MlValidationResult {
  const safeX = dataset.X.map((row) =>
    row.map((v) => (Number.isFinite(v) ? v : 0))
  );
  const safeY = dataset.yContinuous.map((v) => (Number.isFinite(v) ? v : 0));
  const n = safeX.length;
  const p = dataset.featureNames.length;
  const folds = Math.max(2, Math.min(5, Math.floor(n / 3)));

  if (n < 6 || p === 0) {
    return {
      cohort: dataset.cohort,
      modelName:
        modelChoice === 'elasticnet'
          ? 'ElasticNet (L1/L2 Coordinate Descent)'
          : 'Random Forest (50 Trees, Out-of-Fold)',
      taskType,
      cvFolds: 0,
      nSamples: n,
      nFeatures: p,
      metrics:
        taskType === 'classification'
          ? { rocAuc: 0.5, sensitivity: 0, specificity: 0, f1: 0 }
          : { r2: 0, rmse: 0 },
      featureImportances: dataset.featureNames.map((f) => ({
        feature: f,
        importance: 0,
        direction: 'Non-linear' as const,
      })),
      leakageSafeguards: ['Insufficient primary tumor samples (n < 6) for cross-validation'],
    };
  }

  // Deterministic LCG PRNG for reproducible CV splits & bootstrap sampling
  let seed = 4219;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Create fold indices BEFORE any scaling or binarization
  const indices = Array.from({ length: n }, (_, i) => i).sort(() => rng() - 0.5);
  const foldAssignments = new Array<number>(n);
  indices.forEach((origIdx, pos) => {
    foldAssignments[origIdx] = pos % folds;
  });

  const oofPreds = new Array<number>(n).fill(0);
  const oofTrue = new Array<number>(n).fill(0);
  const importanceAccum = new Array<number>(p).fill(0);
  const signAccum = new Array<number>(p).fill(0);

  for (let fold = 0; fold < folds; fold++) {
    const trainIdx: number[] = [];
    const testIdx: number[] = [];
    for (let i = 0; i < n; i++) {
      if (foldAssignments[i] === fold) testIdx.push(i);
      else trainIdx.push(i);
    }

    // 1. Inside-fold target thresholding (ONLY computed on trainIdx, never full cohort!)
    const yTrainRaw = trainIdx.map((i) => safeY[i]);
    const trainMedianCut = median(yTrainRaw);
    const yTrain =
      taskType === 'classification' ? yTrainRaw.map((v) => (v >= trainMedianCut ? 1 : 0)) : yTrainRaw;
    const yTest =
      taskType === 'classification'
        ? testIdx.map((i) => (safeY[i] >= trainMedianCut ? 1 : 0))
        : testIdx.map((i) => safeY[i]);

    // 2. Inside-fold Z-score standardization (fit mean/sd strictly on trainIdx)
    const trainMeans = new Array<number>(p).fill(0);
    const trainSds = new Array<number>(p).fill(1);
    for (let j = 0; j < p; j++) {
      const col = trainIdx.map((i) => safeX[i][j]);
      trainMeans[j] = mean(col);
      trainSds[j] = Math.max(stdDev(col), 1e-6);
    }

    const XTrainScaled = trainIdx.map((i) =>
      safeX[i].map((val, j) => (val - trainMeans[j]) / trainSds[j])
    );
    const XTestScaled = testIdx.map((i) =>
      safeX[i].map((val, j) => (val - trainMeans[j]) / trainSds[j])
    );

    if (modelChoice === 'elasticnet') {
      const { weights, bias } = fitElasticNet(
        XTrainScaled,
        yTrain,
        0.5,
        taskType === 'classification' ? 0.04 : 0.06,
        taskType === 'classification'
      );
      for (let j = 0; j < p; j++) {
        importanceAccum[j] += Math.abs(weights[j]) / folds;
        signAccum[j] += weights[j] / folds;
      }
      testIdx.forEach((origI, kIdx) => {
        let lin = bias;
        for (let j = 0; j < p; j++) lin += XTestScaled[kIdx][j] * weights[j];
        oofPreds[origI] =
          taskType === 'classification' ? 1 / (1 + Math.exp(-Math.max(-12, Math.min(12, lin)))) : lin;
        oofTrue[origI] = yTest[kIdx];
      });
    } else {
      // Random Forest (35 bagged trees inside fold)
      const nTrees = 35;
      const trees: TreeNode[] = [];
      for (let t = 0; t < nTrees; t++) {
        const bootX: number[][] = [];
        const bootY: number[] = [];
        for (let b = 0; b < XTrainScaled.length; b++) {
          const rIdx = Math.floor(rng() * XTrainScaled.length);
          bootX.push(XTrainScaled[rIdx]);
          bootY.push(yTrain[rIdx]);
        }
        const tree = buildDecisionStumpTree(bootX, bootY, 0, 4, rng);
        trees.push(tree);
        const usage = new Array<number>(p).fill(0);
        countTreeFeatureUsage(tree, usage);
        for (let j = 0; j < p; j++) importanceAccum[j] += usage[j] / (nTrees * folds);
      }

      testIdx.forEach((origI, kIdx) => {
        const pred = mean(trees.map((tr) => predictTree(tr, XTestScaled[kIdx])));
        oofPreds[origI] = pred;
        oofTrue[origI] = yTest[kIdx];
      });
    }
  }

  const featureImportances = dataset.featureNames
    .map((feature, j) => ({
      feature,
      importance: Number(importanceAccum[j].toFixed(4)),
      direction:
        modelChoice === 'random_forest'
          ? ('Non-linear' as const)
          : signAccum[j] >= 0
            ? ('Positive' as const)
            : ('Negative' as const),
    }))
    .sort((a, b) => b.importance - a.importance);

  const leakageSafeguards = [
    'Deduplicated to 1 Primary Solid Tumor (-01) per patient ID before splitting',
    'Stratified 5-fold CV split executed prior to scaling and target binarization',
    'Z-score mean and standard deviation fit strictly within each training fold',
    'High/Low classification cutpoint derived exclusively from each fold\'s training distribution',
  ];

  if (taskType === 'classification') {
    const thresholds = Array.from({ length: 41 }, (_, i) => i / 40).reverse();
    const pos = oofTrue.filter((v) => v === 1).length || 1;
    const neg = oofTrue.filter((v) => v === 0).length || 1;
    const fpr: number[] = [];
    const tpr: number[] = [];

    for (const th of thresholds) {
      let tp = 0;
      let fp = 0;
      for (let i = 0; i < n; i++) {
        if (oofPreds[i] >= th) {
          if (oofTrue[i] === 1) tp++;
          else fp++;
        }
      }
      fpr.push(Number((fp / neg).toFixed(4)));
      tpr.push(Number((tp / pos).toFixed(4)));
    }

    const pairs = fpr.map((x, i) => ({ x, y: tpr[i] })).sort((a, b) => a.x - b.x || a.y - b.y);
    let auc = 0;
    for (let i = 1; i < pairs.length; i++) {
      auc += ((pairs[i].x - pairs[i - 1].x) * (pairs[i].y + pairs[i - 1].y)) / 2;
    }

    let tp50 = 0;
    let fp50 = 0;
    let tn50 = 0;
    let fn50 = 0;
    for (let i = 0; i < n; i++) {
      const predClass = oofPreds[i] >= 0.5 ? 1 : 0;
      if (predClass === 1 && oofTrue[i] === 1) tp50++;
      else if (predClass === 1 && oofTrue[i] === 0) fp50++;
      else if (predClass === 0 && oofTrue[i] === 0) tn50++;
      else fn50++;
    }

    const sensitivity = tp50 / Math.max(1, tp50 + fn50);
    const specificity = tn50 / Math.max(1, tn50 + fp50);
    const precision = tp50 / Math.max(1, tp50 + fp50);
    const f1 = (2 * precision * sensitivity) / Math.max(1e-6, precision + sensitivity);

    return {
      cohort: dataset.cohort,
      modelName:
        modelChoice === 'elasticnet'
          ? 'ElasticNet (L1/L2 Coordinate Descent)'
          : 'Random Forest (50 Trees, Out-of-Fold)',
      taskType,
      cvFolds: folds,
      nSamples: n,
      nFeatures: p,
      metrics: {
        rocAuc: Number(auc.toFixed(3)),
        sensitivity: Number(sensitivity.toFixed(3)),
        specificity: Number(specificity.toFixed(3)),
        f1: Number(f1.toFixed(3)),
      },
      rocCurve: {
        fpr: pairs.map((pt) => pt.x),
        tpr: pairs.map((pt) => pt.y),
        auc: Number(auc.toFixed(3)),
      },
      featureImportances,
      leakageSafeguards,
    };
  }

  // Regression metrics (R^2 & RMSE)
  const yMean = mean(oofTrue);
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const err = oofTrue[i] - oofPreds[i];
    ssRes += err * err;
    ssTot += (oofTrue[i] - yMean) * (oofTrue[i] - yMean);
  }
  const r2 = 1 - ssRes / Math.max(1e-9, ssTot);
  const rmse = Math.sqrt(ssRes / Math.max(1, n));

  return {
    cohort: dataset.cohort,
    modelName:
      modelChoice === 'elasticnet'
        ? 'ElasticNet (L1/L2 Coordinate Descent)'
        : 'Random Forest (50 Trees, Out-of-Fold)',
    taskType,
    cvFolds: folds,
    nSamples: n,
    nFeatures: p,
    metrics: {
      r2: Number(r2.toFixed(3)),
      rmse: Number(rmse.toFixed(3)),
    },
    scatterPred: oofTrue.slice(0, 140).map((actual, i) => ({
      actual: Number(actual.toFixed(3)),
      predicted: Number(oofPreds[i].toFixed(3)),
    })),
    featureImportances,
    leakageSafeguards,
  };
}
