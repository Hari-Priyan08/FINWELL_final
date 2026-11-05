"""Stage 5 - Deterministic Financial Calculation Engine. Pure Python; the LLM never computes numbers."""
from collections import defaultdict

def _valid(tx): return [t for t in tx if t["status"] == "Valid"]

def income_expense(tx):
    v = _valid(tx)
    income = sum(t["amount"] for t in v if t["amount"] > 0)
    spend = [t for t in v if t["amount"] < 0]
    invest = -sum(t["amount"] for t in spend if t["category"] == "Investment")
    emi = -sum(t["amount"] for t in spend if t["category"] == "Loan EMI")
    expenses = -sum(t["amount"] for t in spend) - invest
    naive = -sum(t["amount"] for t in tx if t["amount"] < 0 and t["category"] != "Investment")
    by_cat, by_merchant, counts = defaultdict(float), defaultdict(float), defaultdict(int)
    for t in spend:
        if t["category"] != "Investment":
            by_cat[t["category"]] -= t["amount"]; by_merchant[t["merchant"]] -= t["amount"]
    for t in tx: counts[t["status"]] += 1
    return {"income": round(income), "expenses": round(expenses), "emi": round(emi), "investments": round(invest),
            "net_savings": round(income - expenses - invest), "savings_rate_pct": round(100 * (income - expenses) / income, 1) if income else 0,
            "naive_expenses": round(naive), "overcount_prevented": round(naive - expenses),
            "by_category": {k: round(v) for k, v in sorted(by_cat.items(), key=lambda x: -x[1])},
            "top_merchants": {k: round(v) for k, v in sorted(by_merchant.items(), key=lambda x: -x[1])[:6]}, "status_counts": dict(counts)}

def cash_flow(tx):
    """Monthly inflow/outflow/net + running net, and fixed vs discretionary split."""
    m = defaultdict(lambda: {"inflow": 0.0, "outflow": 0.0})
    fixed_cats = {"Housing", "Loan EMI", "Bills & Utilities", "Insurance"}
    fixed = disc = 0.0
    for t in _valid(tx):
        k = t["date"][:7]
        if t["amount"] > 0: m[k]["inflow"] += t["amount"]
        elif t["category"] != "Investment":
            m[k]["outflow"] -= t["amount"]
            if t["category"] in fixed_cats: fixed -= t["amount"]
            else: disc -= t["amount"]
    months, run = [], 0
    for k in sorted(m):
        net = m[k]["inflow"] - m[k]["outflow"]; run += net
        months.append({"month": k, "inflow": round(m[k]["inflow"]), "outflow": round(m[k]["outflow"]), "net": round(net), "cumulative": round(run)})
    return {"months": months, "fixed_expenses": round(fixed), "discretionary_expenses": round(disc),
            "fixed_pct": round(100 * fixed / (fixed + disc), 1) if fixed + disc else 0}

def emi(principal, annual_rate, months):
    r = annual_rate / 1200
    return round(principal / months, 2) if r == 0 else round(principal * r * (1 + r) ** months / ((1 + r) ** months - 1), 2)

def amortization(principal, annual_rate, months, extra=0.0):
    e, r, bal, rows, total_int = emi(principal, annual_rate, months), annual_rate / 1200, principal, [], 0.0
    m = 0
    while bal > 0.5 and m < 1200:
        m += 1; it = bal * r; pr = min(e + extra - it, bal); bal -= pr; total_int += it
        rows.append({"month": m, "emi": round(pr + it), "interest": round(it), "principal": round(pr), "balance": round(max(bal, 0))})
    return {"emi": round(e), "months": m, "total_interest": round(total_int), "total_paid": round(principal + total_int),
            "schedule": rows if len(rows) <= 24 else rows[:12] + rows[-12:]}

def outstanding_debt(loans, monthly_income):
    items, total, total_emi = [], 0, 0
    for l in loans:
        a = amortization(l["principal"], l["rate"], l["months_left"])
        items.append({"name": l["name"], "principal": round(l["principal"]), "rate": l["rate"], "months_left": l["months_left"],
                      "emi": a["emi"], "interest_remaining": a["total_interest"]})
        total += l["principal"]; total_emi += a["emi"]
    return {"loans": items, "total_outstanding": round(total), "total_emi": round(total_emi),
            "debt_to_income_pct": round(100 * total_emi / monthly_income, 1) if monthly_income else None,
            "interest_remaining": sum(i["interest_remaining"] for i in items),
            "status": "Healthy" if monthly_income and total_emi / monthly_income < 0.3 else "Watch" if monthly_income and total_emi / monthly_income < 0.45 else "High"}

def emergency_fund(tx, liquid_balance=None, months_observed=None):
    ie = income_expense(tx)
    months = months_observed or max(1, len({t["date"][:7] for t in _valid(tx)}))
    monthly_exp = ie["expenses"] / months
    if liquid_balance is None:  # latest known balance per source (bank accounts only)
        last = {}
        for t in sorted(tx, key=lambda x: x["date"]):
            if t.get("balance") is not None: last[t["source"]] = t["balance"]
        liquid_balance = sum(last.values()) if last else 0
    have = liquid_balance / monthly_exp if monthly_exp else 0
    target = 6 * monthly_exp
    gap = max(0, target - liquid_balance)
    monthly_save = ie["net_savings"] / months
    return {"monthly_expenses": round(monthly_exp), "liquid_balance": round(liquid_balance), "months_covered": round(have, 1),
            "target_6_months": round(target), "gap": round(gap), "months_to_target": round(gap / monthly_save, 1) if monthly_save > 0 and gap else 0}

def prepay_vs_invest(principal, annual_rate, months_left, lump_sum, invest_return=12.0, tax_on_gains=12.5):
    base, after = amortization(principal, annual_rate, months_left), amortization(principal - lump_sum, annual_rate, months_left, 0)
    e = base["emi"]
    # keep same EMI after prepayment -> tenure shrinks
    r, bal, m1, i1 = annual_rate / 1200, principal - lump_sum, 0, 0.0
    while bal > 0.5 and m1 < 1200: it = bal * r; i1 += it; bal = bal + it - e; m1 += 1
    saved = base["total_interest"] - i1
    g = invest_return / 1200
    invest_gain = (lump_sum * (1 + g) ** months_left - lump_sum) * (1 - tax_on_gains / 100)
    freed = months_left - m1
    fv = sum(e * (1 + g) ** (freed - k) for k in range(freed))
    prepay_gain = saved + (fv - e * freed) * (1 - tax_on_gains / 100)
    return {"emi": e, "tenure_reduced_months": months_left - m1, "interest_saved": round(saved), "prepay_benefit": round(prepay_gain),
            "invest_benefit": round(invest_gain), "better_option": "Prepay loan" if prepay_gain > invest_gain else "Invest",
            "breakeven_return_pct": _breakeven(principal, annual_rate, months_left, lump_sum, tax_on_gains),
            "assumptions": f"Loan {annual_rate}% p.a., investment return {invest_return}% p.a. (not guaranteed), LTCG tax {tax_on_gains}%, freed EMIs reinvested"}

def _breakeven(P, rate, n, L, tax):
    lo, hi = 0.0, 30.0
    for _ in range(25):
        mid = (lo + hi) / 2
        a = _gains(P, rate, n, L, mid, tax)
        lo, hi = (mid, hi) if a[0] > a[1] else (lo, mid)
    return round((lo + hi) / 2, 1)

def _gains(P, rate, n, L, ret, tax):
    e = emi(P, rate, n); r = rate / 1200
    def tot(bal):
        m = i = 0
        while bal > 0.5 and m < 1200: it = bal * r; i += it; bal = bal + it - e; m += 1
        return m, i
    m0, i0 = tot(P); m1, i1 = tot(P - L); g = ret / 1200; freed = n - m1
    fv = sum(e * (1 + g) ** (freed - k) for k in range(freed))
    return (i0 - i1) + (fv - e * freed) * (1 - tax / 100), (L * (1 + g) ** n - L) * (1 - tax / 100)

def health_score(ie, debt, ef):
    sr = ie["savings_rate_pct"]; dti = debt["debt_to_income_pct"] if debt["debt_to_income_pct"] is not None else (100 * ie["emi"] / ie["income"] if ie["income"] else 100)
    parts = {"savings": min(max(sr, 0), 30) / 30 * 40, "debt": max(0, 1 - dti / 50) * 30, "emergency": min(ef["months_covered"], 6) / 6 * 30}
    tips = []
    if sr < 20: tips.append("Savings rate below 20%: review discretionary spend.")
    if dti > 40: tips.append("EMIs exceed 40% of income: avoid new debt, consider prepaying the costliest loan.")
    if ef["months_covered"] < 6: tips.append(f"Emergency fund covers {ef['months_covered']} months; target 6 (gap ₹{ef['gap']:,}).")
    return {"score": round(sum(parts.values())), "components": {k: round(v) for k, v in parts.items()},
            "savings_rate_pct": sr, "debt_to_income_pct": round(dti, 1), "emergency_months": ef["months_covered"], "tips": tips}
