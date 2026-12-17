from __future__ import annotations

import ast
import pathlib
import sys
import unittest

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from analysis.barcode import deduplicate_primary_tumors, parse_tcga_barcode


class TestBackendBarcodeAndSyntax(unittest.TestCase):
    def test_parse_tcga_barcode_types(self) -> None:
        self.assertEqual(parse_tcga_barcode("TCGA-BH-A0H7-01A-11R-A056-07"), ("TCGA-BH-A0H7", "01"))
        self.assertEqual(parse_tcga_barcode("TCGA-BH-A0H7-11A-11R-A056-07"), ("TCGA-BH-A0H7", "11"))
        self.assertEqual(parse_tcga_barcode("TCGA-BH-A0H7-06A-11R-A056-07"), ("TCGA-BH-A0H7", "06"))

    def test_deduplicate_primary_tumors_excludes_metastatic_and_normals(self) -> None:
        barcodes = [
            "TCGA-A1-A0SD-01A",
            "TCGA-A1-A0SD-01B",  # duplicate patient primary tumor
            "TCGA-A1-A0SD-11A",  # matched normal (not in primary-tumor slice)
            "TCGA-A2-A04P-06A",  # metastatic excluded
            "TCGA-A2-A04P-01A",
        ]
        values = [9.5, 9.8, 6.2, 11.1, 8.7]
        kept_ids, kept_vals, met_excl, dup_rem = deduplicate_primary_tumors(barcodes, values)
        self.assertEqual(kept_ids, ["TCGA-A1-A0SD-01A", "TCGA-A2-A04P-01A"])
        self.assertEqual(kept_vals, [9.5, 8.7])
        self.assertEqual(met_excl, 1)
        self.assertEqual(dup_rem, 1)

    def test_all_backend_python_files_parse_cleanly(self) -> None:
        py_files = list(BACKEND_DIR.rglob("*.py"))
        self.assertGreaterEqual(len(py_files), 7)
        for path in py_files:
            src = path.read_text(encoding="utf-8")
            ast.parse(src, filename=str(path))


if __name__ == "__main__":
    unittest.main()
