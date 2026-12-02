import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class MetadataTests(unittest.TestCase):
    def test_manifest(self):
        manifest = json.loads((ROOT / "custom_components/ambient_display/manifest.json").read_text())
        self.assertEqual(manifest["domain"], "ambient_display")
        self.assertEqual(manifest["version"], "0.2.0")
        self.assertEqual(manifest["requirements"], [])
        self.assertTrue(manifest["config_flow"])
        self.assertEqual(set(manifest["dependencies"]), {"cast", "frontend", "lovelace"})

    def test_translations(self):
        directory = ROOT / "custom_components/ambient_display"
        self.assertEqual(json.loads((directory / "strings.json").read_text()), json.loads((directory / "translations/en.json").read_text()))
