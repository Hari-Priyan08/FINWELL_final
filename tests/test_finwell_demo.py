"""Run with python -m unittest discover -s tests -p test_finwell_demo.py"""
import unittest
from analytics.engine import income_expense, emi, amortization


class DemoChecks(unittest.TestCase):
    def test_reconciled_spending(self):
        def row(amount, category, status="Valid"):
            return dict(amount=amount, category=category, status=status, merchant="Example")

        result = income_expense([
            row(30000, "Salary"),
            row(-1200, "Groceries"),
            row(-1200, "Groceries", "Duplicate"),
            row(-2000, "Investment"),
        ])
        self.assertEqual(result["expenses"], 1200)
        self.assertEqual(result["overcount_prevented"], 1200)
        self.assertEqual(result["investments"], 2000)
        self.assertEqual(result["net_savings"], 26800)

    def test_zero_interest(self):
        self.assertEqual(emi(12000, 0, 12), 1000)
        self.assertEqual(amortization(12000, 0, 12)["emi"], 1000)

    def test_one_month_interest(self):
        self.assertAlmostEqual(emi(10000, 12, 1), 10100, places=2)
