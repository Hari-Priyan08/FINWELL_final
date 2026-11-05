"""Stage 3 - Transaction Reconciliation Engine.
Merchant normalization -> classification -> duplicate detection -> internal transfer matching -> refund identification -> confidence scores.
"""
import re
from datetime import date
from difflib import SequenceMatcher

MERCHANTS = {  # canonical merchant: patterns
    "Swiggy": ["SWIGGY"], "Zomato": ["ZOMATO"], "Uber": ["UBER"], "Ola": ["OLA "], "Amazon": ["AMAZON", "AMZN"],
    "Flipkart": ["FLIPKART"], "Myntra": ["MYNTRA"], "BigBasket": ["BIGBASKET", "BBNOW"], "Blinkit": ["BLINKIT"],
    "Netflix": ["NETFLIX"], "Spotify": ["SPOTIFY"], "Decathlon": ["DECATHLON"], "Shell": ["SHELL"], "HP Petrol": ["HPCL", "HP PETROL"],
    "Electricity": ["ELECTRICITY", "TNEB", "BESCOM", "MSEDCL"], "Airtel": ["AIRTEL"], "Jio": ["JIO"],
}
CATEGORIES = {
    "Income": ["SALARY", "INTEREST CREDIT", "INT CR", "DIVIDEND"], "Loan EMI": ["EMI", "LOAN"],
    "Investment": ["SIP", "MUTUAL FUND", " MF", "ZERODHA", "GROWW"], "Housing": ["RENT"],
    "Food": ["SWIGGY", "ZOMATO", "RESTAURANT"], "Groceries": ["BIGBASKET", "BLINKIT", "DMART", "GROCERY"],
    "Transport": ["UBER", "OLA ", "PETROL", "SHELL", "HPCL", "METRO", "IRCTC"], "Shopping": ["AMAZON", "FLIPKART", "MYNTRA", "DECATHLON"],
    "Bills & Utilities": ["ELECTRICITY", "TNEB", "AIRTEL", "JIO", "NETFLIX", "SPOTIFY", "BROADBAND"],
    "Insurance": ["INSURANCE", "LIC ", "PREMIUM"], "Cash": ["ATM", "CASH WDL"],
}
TRANSFER_KW = ["CC BILL", "CREDIT CARD PAYMENT", "PAYMENT RECEIVED", "SELF TRANSFER", "TRANSFER TO", "TRANSFER FROM", "OWN ACCOUNT", "IMPS SELF", "NEFT SELF"]

def normalize_merchant(desc):
    u = " " + desc.upper() + " "
    for name, pats in MERCHANTS.items():
        if any(p in u for p in pats):
            return name
    # strip UPI/NEFT/IMPS noise: refs, VPA handles, numbers
    s = re.sub(r"(UPI|NEFT|IMPS|RTGS|POS|ACH|NACH)[/\-: ]*", " ", desc.upper())
    s = re.sub(r"\S+@\S+|\d{4,}|[/\-_:*#]", " ", s)
    words = [w for w in s.split() if len(w) > 2 and w not in {"THE", "PVT", "LTD", "ORDER", "PAYMENT", "INDIA", "TXN"}]
    return " ".join(words[:3]).title() or "Unknown"

def classify(desc):
    u = " " + desc.upper() + " "
    for c, kws in CATEGORIES.items():
        if any(k in u for k in kws):
            return c, 0.95
    return "Other", 0.5

def sim(a, b):
    return SequenceMatcher(None, a.lower(), b.lower()).ratio()

def days(a, b):
    return abs((date.fromisoformat(a) - date.fromisoformat(b)).days)

def reconcile(rows):
    tx = [dict(r, id=i, merchant=normalize_merchant(r["description"]), status="Valid", note="", confidence=1.0) for i, r in enumerate(rows)]
    for t in tx:
        t["category"], t["class_conf"] = classify(t["description"])
    is_xfer = lambda t: any(k in t["description"].upper() for k in TRANSFER_KW)
    for i, a in enumerate(tx):
        for b in tx[i + 1:]:
            if a["source"] == b["source"] or a["status"] != "Valid" or b["status"] != "Valid":
                continue
            gap = days(a["date"], b["date"])
            if gap > 3: continue
            ms = 1.0 if a["merchant"] == b["merchant"] else sim(a["merchant"], b["merchant"])
            # Duplicate: same spend reported by two sources (bank statement + UPI app)
            if a["amount"] == b["amount"] and gap <= 2 and ms > 0.6 and not is_xfer(a):
                app = lambda t: any(k in t["source"].upper() for k in ["UPI", "GPAY", "PHONEPE", "PAYTM"])
                keep, drop = (b, a) if app(a) and not app(b) else (a, b)  # bank statement is the record of truth
                drop.update(status="Duplicate", note=f"Same as #{keep['id']} ({keep['source']})", confidence=round(0.55 + 0.4 * ms + (0.05 if gap == 0 else 0) - 0.05 * gap, 2))
            # Internal transfer: equal & opposite between own accounts
            elif a["amount"] == -b["amount"] and (is_xfer(a) or is_xfer(b)):
                conf = 0.97 if is_xfer(a) and is_xfer(b) else 0.8
                a.update(status="Internal transfer", note=f"Pairs with #{b['id']} ({b['source']})", confidence=conf, category="Transfer")
                b.update(status="Internal transfer", note=f"Pairs with #{a['id']} ({a['source']})", confidence=conf, category="Transfer")
    # Refunds: credit from a merchant matching an earlier debit (within 45 days)
    for r in [t for t in tx if t["amount"] > 0 and t["status"] == "Valid" and t["category"] != "Income"]:
        cands = [o for o in tx if o["status"] == "Valid" and o["amount"] == -r["amount"] and o["merchant"] == r["merchant"]
                 and o["date"] <= r["date"] and days(o["date"], r["date"]) <= 45]
        if cands:
            o = cands[-1]; conf = 0.98 if "REFUND" in r["description"].upper() or "REVERSAL" in r["description"].upper() else 0.8
            r.update(status="Refunded", note=f"Refund of #{o['id']}", confidence=conf)
            o.update(status="Refunded", note=f"Refunded by #{r['id']}", confidence=conf)
    for t in tx:
        if t["status"] == "Valid":
            t["confidence"] = t["class_conf"]
        del t["class_conf"]
    return tx
