import json
from pathlib import Path
import struct
import unittest
import zlib

ROOT=Path(__file__).resolve().parents[1]
class PackagingTests(unittest.TestCase):
    def test_hacs_structure(self):
        components=ROOT/"custom_components"
        self.assertEqual([p.name for p in components.iterdir() if p.is_dir()],["ambient_display"])
        root=components/"ambient_display"
        manifest=json.loads((root/"manifest.json").read_text())
        self.assertTrue({"domain","documentation","issue_tracker","codeowners","name","version"}<=manifest.keys())
        self.assertEqual(manifest["domain"],root.name)
        self.assertEqual(json.loads((ROOT/"hacs.json").read_text())["name"],manifest["name"])
        for name in ("__init__.py","config_flow.py","services.yaml","frontend/clock.js","translations/en.json","translations/hu.json","translations/ru.json","translations/uk.json"):
            self.assertTrue((root/name).is_file(),name)
    def test_brand_png(self):
        data=(ROOT/"custom_components/ambient_display/brand/icon.png").read_bytes()
        self.assertEqual(data[:8],b"\x89PNG\r\n\x1a\n")
        self.assertEqual(struct.unpack(">II",data[16:24]),(128,128))
        pos=8
        while pos<len(data):
            size=struct.unpack(">I",data[pos:pos+4])[0]
            self.assertEqual(zlib.crc32(data[pos+4:pos+8+size]),struct.unpack(">I",data[pos+8+size:pos+12+size])[0])
            pos+=12+size
        self.assertEqual(pos,len(data))
