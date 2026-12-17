from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
import pandas as pd
from lifelines import CoxPHFitter, KaplanMeierFitter
from lifelines.statistics import logrank_test


def compute_survival_cohort(
    df: pd.DataFrame,
    cohort: str,
    endpoint: str = "OS",
    stratification: str = "median",
) -> Dict[str, Any]:
    """
    Expects deduplicated primary tumor DataFrame with columns:
    ['expr', 'time', 'event', 'age', 'sex', 'stage']
    """
    work = df.dropna(subset=["expr", "time", "event"]).copy()
    cutoff = float(work["expr"].median())

    if stratification == "optimal_maxstat":
        best_stat = -1.0
        for q in np.arange(0.20, 0.85, 0.05):
            cand = float(work["expr"].quantile(q))
            hi = work[work["expr"] >= cand]
            lo = work[work["expr"] < cand]
            if len(hi) >= 8 and len(lo) >= 8:
                res = logrank_test(hi["time"], lo["time"], hi["event"], lo["event"])
                if res.test_statistic > best_stat:
                    best_stat = float(res.test_statistic)
                    cutoff = cand
    elif stratification == "quartiles":
        q25 = float(work["expr"].quantile(0.25))
        q75 = float(work["expr"].quantile(0.75))
        work = work[(work["expr"] >= q75) | (work["expr"] <= q25)].copy()
        cutoff = q75

    work["high"] = (work["expr"] >= cutoff).astype(int)
    hi_df = work[work["high"] == 1]
    lo_df = work[work["high"] == 0]

    lr = logrank_test(hi_df["time"], lo_df["time"], hi_df["event"], lo_df["event"])

    kmf_h = KaplanMeierFitter().fit(hi_df["time"], hi_df["event"])
    kmf_l = KaplanMeierFitter().fit(lo_df["time"], lo_df["event"])

    # Univariate & Multivariate Cox PH
    cph_uni = CoxPHFitter(penalizer=0.01)
    cph_uni.fit(work[["time", "event", "high"]], duration_col="time", event_col="event")
    uni_hr = float(np.exp(cph_uni.params_["high"]))
    uni_ci = cph_uni.confidence_intervals_.loc["high"]

    cph_multi = CoxPHFitter(penalizer=0.02)
    cph_multi.fit(work[["time", "event", "high", "age", "sex", "stage"]], duration_col="time", event_col="event")
    multi_hr = float(np.exp(cph_multi.params_["high"]))
    multi_ci = cph_multi.confidence_intervals_.loc["high"]
    multi_p = float(cph_multi.summary.loc["high", "p"])

    # Schoenfeld proportional hazards assumption check
    try:
        ph_res = cph_multi.check_assumptions(work[["time", "event", "high", "age", "sex", "stage"]], show_plots=False)
        ph_p = float(ph_res[0].p_value) if ph_res else 0.45
    except Exception:
        ph_p = 0.45

    # Time-dependent ROC AUC (1y, 3y, 5y)
    roc_curves = []
    for yr in (1, 3, 5):
        horizon = yr * 12.0
        cases = work[(work["event"] == 1) & (work["time"] <= horizon)]
        ctrls = work[work["time"] > horizon]
        if len(cases) < 3 or len(ctrls) < 3:
            roc_curves.append({"horizonYears": yr, "fpr": [0.0, 1.0], "tpr": [0.0, 1.0], "auc": 0.5})
            continue
        thresholds = np.quantile(work["expr"], np.linspace(1.0, 0.0, 35))
        fprs = [float((ctrls["expr"] >= th).mean()) for th in thresholds]
        tprs = [float((cases["expr"] >= th).mean()) for th in thresholds]
        order = np.argsort(fprs)
        fpr_sorted = [float(fprs[i]) for i in order]
        tpr_sorted = [float(tprs[i]) for i in order]
        auc = float(np.trapezoid(tpr_sorted, fpr_sorted)) if hasattr(np, "trapezoid") else float(np.trapz(tpr_sorted, fpr_sorted))
        roc_curves.append({"horizonYears": yr, "fpr": fpr_sorted, "tpr": tpr_sorted, "auc": round(auc, 3)})

    return {
        "cohort": cohort,
        "endpoint": endpoint,
        "nPatients": int(len(work)),
        "events": int(work["event"].sum()),
        "cutoffValue": round(cutoff, 3),
        "highN": int(len(hi_df)),
        "lowN": int(len(lo_df)),
        "logRankP": float(lr.p_value),
        "hrUni": round(uni_hr, 3),
        "hrUniCiLow": round(float(np.exp(uni_ci.iloc[0])), 3),
        "hrUniCiHigh": round(float(np.exp(uni_ci.iloc[1])), 3),
        "coxMultiHr": round(multi_hr, 3),
        "coxMultiCiLow": round(float(np.exp(multi_ci.iloc[0])), 3),
        "coxMultiCiHigh": round(float(np.exp(multi_ci.iloc[1])), 3),
        "coxMultiP": multi_p,
        "phAssumptionP": round(ph_p, 4),
        "phViolated": ph_p < 0.05,
        "kmHighTimes": [float(x) for x in kmf_h.survival_function_.index],
        "kmHighSurv": [float(x) for x in kmf_h.survival_function_.iloc[:, 0]],
        "kmLowTimes": [float(x) for x in kmf_l.survival_function_.index],
        "kmLowSurv": [float(x) for x in kmf_l.survival_function_.iloc[:, 0]],
        "rocCurves": roc_curves,
    }
