"""Reproducible custom asset and runtime dependency budgets, not Pi benchmarks."""
import gzip
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]
class BudgetTests(unittest.TestCase):
    def test_compressed_frontend_budget(self):
        path=ROOT/"custom_components/ambient_display/frontend/clock.js"
        size=len(gzip.compress(path.read_bytes(),mtime=0))
        print(f"Custom frontend: {path.stat().st_size} bytes raw; {size} bytes gzip")
        self.assertLessEqual(size,150_000)
    def test_zero_new_runtime_packages(self):
        manifest=json.loads((ROOT/"custom_components/ambient_display/manifest.json").read_text())
        self.assertEqual(manifest["requirements"],[])
