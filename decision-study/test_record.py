"""Usage: python3 -B decision-study/test_record.py unpacked/Timbre"""
import json
from pathlib import Path
import sys
import unittest

import record


class Study(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.commits, cls.rows = record.record(ROOT)

    def test_inputs(self):
        sample = json.loads((ROOT / record.ACCEPT / "sample-pilot.json").read_bytes())
        for key, case in record.variants(sample).items():
            for part in ("bookings", "invoices"):
                case[part][0]["amount_minor"] = 54000
            self.assertEqual(sample, case, key)

    def test_decisions(self):
        for key, expected in (("original", (0, 0)), ("penny", (1, 1)), ("stale", (0, 1))):
            self.assertEqual(tuple(self.rows[key][tool]["exit"] for tool in ("ts", "py")), expected)
        self.assertEqual(json.loads(self.rows["stale"]["ts"]["stdout"])["matched_minor"], 33000)
        checks = json.loads(self.rows["stale"]["py"]["stdout"])["checks"]
        self.assertEqual(checks["booking"]["status"], "failed")
        for check in ("billing", "recovery"):
            self.assertEqual(checks[check], {"status": "blocked", "by": ["booking"]})
        self.assertEqual(json.loads(self.rows["penny"]["ts"]["stdout"])["exceptions"][0]["issues"], ["amount_mismatch"])

    def test_published_page(self):
        page = record.render(self.commits, self.rows)
        self.assertEqual(page, (record.HERE / "index.html").read_text(encoding="utf-8"))
        styles = (record.HERE / "study.css").read_text(encoding="utf-8")
        for key in self.rows:
            self.assertIn(f'id="{key}-panel"', page)
            self.assertIn(f'for="{key}"', page)
            self.assertIn(f'#{key}:checked~#{key}-panel', styles)


if __name__ == "__main__":
    ROOT = Path(sys.argv.pop(1))
    unittest.main()
