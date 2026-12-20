"""Verify ZIP integrity and worksheet cell types with Python's standard library."""
import io
import subprocess
import unittest
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}

class WorkbookTests(unittest.TestCase):
    def test_workbook_package(self):
        data = subprocess.check_output(
            ["node", "-e", "process.stdout.write(require('./src/xlsx').create([{barcode:'00001',name:'=2+3 & <test>',location:'A-1',quantity:4}]))"],
            cwd=ROOT,
        )
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            self.assertIsNone(archive.testzip())
            self.assertIn("xl/workbook.xml", archive.namelist())
            for path in archive.namelist():
                ET.fromstring(archive.read(path))
            sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
            cells = {c.attrib["r"]: c for c in sheet.findall(".//s:c", NS)}
            self.assertEqual(cells["A2"].findtext(".//s:t", namespaces=NS), "00001")
            self.assertEqual(cells["B2"].findtext(".//s:t", namespaces=NS), "=2+3 & <test>")
            self.assertEqual(cells["B2"].attrib["t"], "inlineStr")
            self.assertIsNone(cells["B2"].find("s:f", NS))
            self.assertEqual(cells["D2"].findtext("s:v", namespaces=NS), "4")

if __name__ == "__main__":
    unittest.main()
