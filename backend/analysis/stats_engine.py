from __future__ import annotations

import math
from typing import Dict, List, Tuple
import numpy as np
from scipy import stats
from statsmodels.stats.multitest import multipletests

from analysis.barcode import deduplicate_primary_tumors, parse_tcga_barcode

__all__ = [
    "parse_tcga_barcode",
    "deduplicate_primary_tumors",
    "differential_expression_stats",
    "adjust_fdr_bh",
    "correlation_test",
]


def differential_expression_stats(
    tumor_vals: np.ndarray,
    normal_vals: np.ndarray,
    prior_var: float = 0.35,
    prior_df: float = 4.0,
) -> Dict[str, float]:
    """Two-sided Wilcoxon rank-sum + empirical Bayes moderated t-test with 95% CI."""
    t_arr = np.asarray(tumor_vals, dtype=float)
    n_arr = np.asarray(normal_vals, dtype=float)
    t_arr = t_arr[np.isfinite(t_arr)]
    n_arr = n_arr[np.isfinite(n_arr)]

    n_t, n_n = len(t_arr), len(n_arr)
    if n_t < 2 or n_n < 2:
        return {
            "log2FC": 0.0,
            "ci95Low": 0.0,
            "ci95High": 0.0,
            "wilcoxonP": 1.0,
            "moderatedTP": 1.0,
        }

    _, wil_p = stats.mannwhitneyu(t_arr, n_arr, alternative="two-sided")

    m_t = float(np.mean(t_arr))
    m_n = float(np.mean(n_arr))
    log2fc = m_t - m_n

    v_t = float(np.var(t_arr, ddof=1))
    v_n = float(np.var(n_arr, ddof=1))
    df_sample = n_t + n_n - 2
    pooled_var = ((n_t - 1) * v_t + (n_n - 1) * v_n) / max(df_sample, 1)

    post_var = (df_sample * pooled_var + prior_df * prior_var) / (df_sample + prior_df)
    total_df = df_sample + prior_df
    se = math.sqrt(max(post_var * (1.0 / n_t + 1.0 / n_n), 1e-12))
    mod_t = log2fc / se
    mod_p = float(2.0 * stats.t.sf(abs(mod_t), df=total_df))
    t_crit = float(stats.t.ppf(0.975, df=total_df))

    return {
        "log2FC": round(log2fc, 4),
        "ci95Low": round(log2fc - t_crit * se, 4),
        "ci95High": round(log2fc + t_crit * se, 4),
        "wilcoxonP": 1.0 if not math.isfinite(float(wil_p)) else float(wil_p),
        "moderatedTP": 1.0 if not math.isfinite(mod_p) else mod_p,
    }


def adjust_fdr_bh(p_values: List[float]) -> List[float]:
    if not p_values:
        return []
    safe_p = [1.0 if (not math.isfinite(p) or p < 0 or p > 1) else float(p) for p in p_values]
    _, adj, _, _ = multipletests(safe_p, method="fdr_bh")
    return [float(x) for x in adj]


def correlation_test(x: np.ndarray, y: np.ndarray, method: str = "spearman") -> Tuple[float, float]:
    x_arr = np.asarray(x, dtype=float)
    y_arr = np.asarray(y, dtype=float)
    mask = np.isfinite(x_arr) & np.isfinite(y_arr)
    x_clean = x_arr[mask]
    y_clean = y_arr[mask]
    if len(x_clean) < 4:
        return 0.0, 1.0
    if float(np.std(x_clean)) <= 1e-12 or float(np.std(y_clean)) <= 1e-12:
        return 0.0, 1.0
    if method == "pearson":
        r, p = stats.pearsonr(x_clean, y_clean)
    else:
        r, p = stats.spearmanr(x_clean, y_clean)
    r_val = 0.0 if not math.isfinite(float(r)) else float(r)
    p_val = 1.0 if not math.isfinite(float(p)) else float(p)
    return r_val, p_val
