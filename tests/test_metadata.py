import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class MetadataTests(unittest.TestCase):
    def test_manifest(self):
        manifest = json.loads((ROOT / "custom_components/ambient_display/manifest.json").read_text())
        self.assertEqual(manifest["domain"], "ambient_display")
        self.assertEqual(manifest["version"], "0.9.2")
        self.assertEqual(manifest["requirements"], [])
        self.assertTrue(manifest["config_flow"])
        self.assertEqual(set(manifest["dependencies"]), {"cast", "frontend", "http", "lovelace"})

    def test_translations(self):
        directory = ROOT / "custom_components/ambient_display"
        self.assertEqual(json.loads((directory / "strings.json").read_text()), json.loads((directory / "translations/en.json").read_text()))

    def test_four_translation_catalogs_match(self):
        import re
        directory = ROOT / "custom_components/ambient_display/translations"
        def flatten(data, prefix=""):
            result = {}
            for key, value in data.items():
                path = prefix + "/" + key
                if isinstance(value, dict):
                    result.update(flatten(value,path))
                else:
                    result[path] = value
            return result
        en = flatten(json.loads((directory / "en.json").read_text()))
        for code in ("hu","ru","uk"):
            translated = flatten(json.loads((directory / f"{code}.json").read_text()))
            self.assertEqual(set(en),set(translated),code)
            for key, text in translated.items():
                self.assertTrue(isinstance(text,str) and text.strip(),key)
                self.assertEqual(set(re.findall(r"\{[^}]+\}",text)),set(re.findall(r"\{[^}]+\}",en[key])),key)
