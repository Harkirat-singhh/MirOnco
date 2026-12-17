from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import ElasticNet, LogisticRegression
from sklearn.metrics import (
    confusion_matrix,
    f1_score,
    r2_score,
    roc_auc_score,
    roc_curve,
    root_mean_squared_error,
)
from sklearn.model_selection import KFold, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


def run_leakage_free_cv(
    X: np.ndarray,
    y_continuous: np.ndarray,
    feature_names: List[str],
    model_type: str = "elasticnet",
    task_type: str = "classification",
) -> Dict[str, Any]:
    """
    Leakage-free 5-fold CV:
    1. Split train/test indices BEFORE any scaling or target thresholding.
    2. Compute High/Low median threshold strictly inside each training fold.
    3. Fit StandardScaler strictly inside each training fold via sklearn Pipeline.
    """
    n_samples = len(y_continuous)
    oof_preds = np.zeros(n_samples, dtype=float)
    oof_true = np.zeros(n_samples, dtype=float)
    importances = np.zeros(len(feature_names), dtype=float)

    splitter = KFold(n_splits=5, shuffle=True, random_state=42)

    for train_idx, test_idx in splitter.split(X):
        X_train, X_test = X[train_idx], X[test_idx]
        y_train_cont, y_test_cont = y_continuous[train_idx], y_continuous[test_idx]

        # Inside-fold target thresholding
        if task_type == "classification":
            fold_cut = float(np.median(y_train_cont))
            y_train = (y_train_cont >= fold_cut).astype(int)
            y_test = (y_test_cont >= fold_cut).astype(int)
            if model_type == "elasticnet":
                est = LogisticRegression(penalty="elasticnet", solver="saga", l1_ratio=0.5, max_iter=1000, random_state=42)
            else:
                est = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=42)
        else:
            y_train = y_train_cont
            y_test = y_test_cont
            if model_type == "elasticnet":
                est = ElasticNet(alpha=0.06, l1_ratio=0.5, max_iter=2000, random_state=42)
            else:
                est = RandomForestRegressor(n_estimators=100, max_depth=5, random_state=42)

        pipe = Pipeline([("scaler", StandardScaler()), ("model", est)])
        pipe.fit(X_train, y_train)

        if task_type == "classification":
            oof_preds[test_idx] = pipe.predict_proba(X_test)[:, 1]
        else:
            oof_preds[test_idx] = pipe.predict(X_test)
        oof_true[test_idx] = y_test

        fitted_model = pipe.named_steps["model"]
        if hasattr(fitted_model, "coef_"):
            coef = np.ravel(fitted_model.coef_)
            importances += np.abs(coef) / 5.0
        elif hasattr(fitted_model, "feature_importances_"):
            importances += fitted_model.feature_importances_ / 5.0

    feat_list = sorted(
        [{"feature": name, "importance": round(float(imp), 4)} for name, imp in zip(feature_names, importances)],
        key=lambda d: d["importance"],
        reverse=True,
    )

    if task_type == "classification":
        auc = float(roc_auc_score(oof_true, oof_preds))
        fpr, tpr, _ = roc_curve(oof_true, oof_preds)
        pred_bin = (oof_preds >= 0.5).astype(int)
        tn, fp, fn, tp = confusion_matrix(oof_true, pred_bin).ravel()
        sens = float(tp / max(1, tp + fn))
        spec = float(tn / max(1, tn + fp))
        f1 = float(f1_score(oof_true, pred_bin))
        return {
            "taskType": "classification",
            "metrics": {
                "rocAuc": round(auc, 3),
                "sensitivity": round(sens, 3),
                "specificity": round(spec, 3),
                "f1": round(f1, 3),
            },
            "rocCurve": {
                "fpr": [round(float(x), 4) for x in fpr],
                "tpr": [round(float(x), 4) for x in tpr],
                "auc": round(auc, 3),
            },
            "featureImportances": feat_list,
        }

    return {
        "taskType": "regression",
        "metrics": {
            "r2": round(float(r2_score(oof_true, oof_preds)), 3),
            "rmse": round(float(root_mean_squared_error(oof_true, oof_preds)), 3),
        },
        "featureImportances": feat_list,
    }
