import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "compute_lz.py"


def load():
    spec = importlib.util.spec_from_file_location("compute_lz", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ComputeLzTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = load()

    def test_frequency_uses_all_ten_vacancies(self):
        rows = self.mod.vacancies()
        self.assertEqual(rows["n"], 10)
        self.assertEqual(rows["channels"]["hh.kz"], 9)

    def test_finance_sensitivity_turns_roi_negative(self):
        money = self.mod.finance()
        self.assertEqual(money["own_3y_kzt"], 2_133_000)
        self.assertGreater(money["roi_3y"], 0)
        self.assertLess(money["sensitivity"]["roi"], 0)

    def test_forecast_keeps_zero_weeks_and_seed(self):
        forecast = self.mod.monte_carlo()
        self.assertEqual(forecast["history"].count(0), 2)
        self.assertEqual(forecast["seed"], 42)
        self.assertEqual(forecast["runs"], 10_000)
        self.assertEqual(forecast["p85_weeks"], 11)
        self.assertEqual(forecast["p85_date"], "2026-12-28")
        self.assertEqual(forecast["p50_date"], "2026-12-14")

    def test_wsjf_has_ten_ranked_items(self):
        ranked = self.mod.wsjf()["items"]
        self.assertEqual(len(ranked), 10)
        self.assertGreaterEqual(ranked[0]["wsjf"], ranked[-1]["wsjf"])
        self.assertEqual({item["id"] for item in ranked}, {f"I{i}" for i in range(1, 11)})


if __name__ == "__main__":
    unittest.main()
