from __future__ import annotations

from typing import List, Tuple


def parse_tcga_barcode(barcode: str) -> Tuple[str, str]:
    """Return (12-char patient_id, 2-char sample_type_code: '01', '11', '06', etc.)."""
    parts = barcode.strip().upper().split("-")
    if len(parts) >= 4 and parts[0] == "TCGA":
        patient_id = "-".join(parts[:3])
        code = parts[3][:2]
        return patient_id, code
    return barcode.strip()[:12], "01"


def deduplicate_primary_tumors(
    barcodes: List[str], values: List[float]
) -> Tuple[List[str], List[float], int, int]:
    """Retain strictly 1 Primary Solid Tumor (-01) per patient and exclude Metastatic (-06)."""
    seen_patients = set()
    kept_ids: List[str] = []
    kept_vals: List[float] = []
    metastatic_excluded = 0
    duplicates_removed = 0

    for bc, val in zip(barcodes, values):
        patient_id, code = parse_tcga_barcode(bc)
        if code == "06":
            metastatic_excluded += 1
            continue
        if code != "01":
            continue
        if patient_id in seen_patients:
            duplicates_removed += 1
            continue
        seen_patients.add(patient_id)
        kept_ids.append(bc)
        kept_vals.append(val)

    return kept_ids, kept_vals, metastatic_excluded, duplicates_removed
