"""Stage 2 - Data Ingestion & Preprocessing.
Accepts CSV or PDF bank statements -> extracts rows -> validates -> cleans/normalizes -> standard CSV.
Standard schema: date (YYYY-MM-DD), description, amount (+credit / -debit), balance, source
"""
import csv, io, re
from datetime import datetime

DATE_FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y", "%d %b %Y", "%d-%b-%Y", "%d %b %y", "%d-%b-%y", "%d.%m.%Y", "%m/%d/%Y"]
COLS = {  # header aliases used by Indian banks
    "date": ["date", "txn date", "transaction date", "value date", "tran date", "posting date"],
    "description": ["description", "narration", "particulars", "details", "remarks", "transaction details"],
    "debit": ["debit", "withdrawal", "withdrawal amt", "withdrawals", "dr", "debit amount"],
    "credit": ["credit", "deposit", "deposit amt", "deposits", "cr", "credit amount"],
    "amount": ["amount", "txn amount", "transaction amount"],
    "balance": ["balance", "closing balance", "running balance", "available balance"],
    "source": ["source", "account"],
}
SKIP = re.compile(r"opening balance|closing balance|total|statement summary|brought forward|carried forward", re.I)

def parse_date(s):
    s = str(s).strip().replace(",", "")
    for f in DATE_FORMATS:
        try:
            return datetime.strptime(s, f).date().isoformat()
        except ValueError:
            pass
    return None

def num(s):
    if s is None: return None
    s = str(s).replace(",", "").replace("₹", "").replace("INR", "").strip()
    neg = s.endswith("Dr") or s.endswith("DR") or s.startswith("-") or (s.startswith("(") and s.endswith(")"))
    s = re.sub(r"[^\d.]", "", s)
    if not s or s == ".": return None
    v = float(s)
    return -v if neg else v

def map_header(header):
    m = {}
    for i, h in enumerate(header):
        h = h.strip().lower().replace(".", "")
        for k, aliases in COLS.items():
            if k not in m and h in aliases:
                m[k] = i
    return m

def rows_from_table(table, source):
    """table: list of lists, first matching row is header."""
    out, hdr_idx, m = [], None, {}
    for i, r in enumerate(table):
        mm = map_header([str(c or "") for c in r])
        if "date" in mm and "description" in mm:
            hdr_idx, m = i, mm
            break
    if hdr_idx is None:
        return out
    for r in table[hdr_idx + 1:]:
        g = lambda k: (r[m[k]] if k in m and m[k] < len(r) else None)
        out.append({"date": g("date"), "description": g("description"), "debit": g("debit"), "credit": g("credit"),
                    "amount": g("amount"), "balance": g("balance"), "source": g("source") or source})
    return out

LINE = re.compile(r"^(\d{1,2}[/\-. ](?:\d{1,2}|[A-Za-z]{3})[/\-. ]\d{2,4})\s+(.+?)\s+(-?[\d,]+\.\d{2}(?:\s*(?:Cr|Dr|CR|DR))?)(?:\s+(-?[\d,]+\.\d{2}(?:\s*(?:Cr|Dr|CR|DR))?))?(?:\s+(-?[\d,]+\.\d{2}(?:\s*(?:Cr|Dr|CR|DR))?))?\s*$")

def rows_from_text(text, source):
    """Fallback for PDFs without detectable tables: regex each line; sign inferred from running balance."""
    out = []
    for line in text.splitlines():
        mt = LINE.match(line.strip())
        if not mt: continue
        nums = [x for x in mt.groups()[2:] if x]
        out.append({"date": mt.group(1), "description": mt.group(2), "amount_raw": nums[:-1] if len(nums) > 1 else nums,
                    "balance": nums[-1] if len(nums) > 1 else None, "source": source, "_text": True})
    return out

def builtin_pdf_text(data):
    """Zero-dependency PDF text extractor (zlib streams + Tm/Td/Tj/TJ operators), grouped into lines by y-position."""
    import zlib
    items = []
    for m in re.finditer(rb"stream\r?\n(.*?)\s*endstream", data, re.S):
        s = m.group(1)
        if s.rstrip().endswith(b"~>"):  # ASCII85 layer
            import base64
            try: s = base64.a85decode(s.strip(), adobe=True) if s.strip().startswith(b"<~") else base64.a85decode(s.strip()[:-2])
            except Exception: pass
        try: s = zlib.decompress(s)
        except Exception: pass
        try:
            s = s.decode("latin-1")
        except Exception:
            continue
        x = y = 0.0
        for tok in re.finditer(r"([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+T[dD]|\((.*?)(?<!\\)\)\s*Tj|\[(.*?)\]\s*TJ", s, re.S):
            g = tok.groups()
            if g[0] is not None: x, y = float(g[4]), float(g[5])
            elif g[6] is not None: x, y = x + float(g[6]), y + float(g[7])
            else:
                t = g[8] if g[8] is not None else "".join(re.findall(r"\((.*?)(?<!\\)\)", g[9]))
                t = t.replace("\\(", "(").replace("\\)", ")").replace("\\\\", "\\")
                items.append((round(y), x, t))
    lines = {}
    for y, x, t in items:
        lines.setdefault(y, []).append((x, t))
    return "\n".join(" ".join(t for _, t in sorted(v)) for y, v in sorted(lines.items(), key=lambda k: -k[0]))

def extract_pdf(data, source):
    text, tables = "", []
    try:
        import pdfplumber
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            for p in pdf.pages:
                tables += p.extract_tables() or []
                text += (p.extract_text() or "") + "\n"
    except ImportError:
        try:
            from pypdf import PdfReader
            text = "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(data)).pages)
        except ImportError:
            text = builtin_pdf_text(data)
    rows = []
    for t in tables:
        rows += rows_from_table(t, source)
    return rows if rows else rows_from_text(text, source), "pdf-table" if rows else "pdf-text"

def validate_and_clean(raw, source):
    """Returns (clean_rows, report). Infers sign from debit/credit columns, Cr/Dr markers or balance deltas."""
    clean, issues, prev_bal = [], [], None
    for i, r in enumerate(raw):
        desc = re.sub(r"\s+", " ", str(r.get("description") or "")).strip()
        desc = re.sub(r"\s+\d{9,}\b", "", desc)  # cheque / reference numbers
        desc = re.sub(r"\s+\d{1,2}[/\- ](?:\d{1,2}|[A-Za-z]{3})[/\- ]\d{2,4}$", "", desc).strip()  # value date column
        if SKIP.search(desc):
            prev_bal = num(r.get("balance")) if r.get("balance") else prev_bal
            continue
        d = parse_date(r.get("date"))
        if not d:
            issues.append(f"Row {i+1}: unreadable date '{r.get('date')}' - skipped"); continue
        bal = num(r.get("balance"))
        amt = None
        if r.get("_text"):
            cand = r.get("amount_raw") or []
            a = num(cand[0]) if cand else None
            if a is not None and prev_bal is not None and bal is not None:
                delta = round(bal - prev_bal, 2)
                amt = delta if abs(abs(delta) - abs(a)) < 0.01 else (-abs(a) if re.search(r"Dr", str(cand[0]), re.I) else a)
            else:
                amt = a
        else:
            dr, cr = num(r.get("debit")), num(r.get("credit"))
            if dr or cr:
                amt = (cr or 0) - abs(dr or 0)
            else:
                amt = num(r.get("amount"))
                if amt is not None and prev_bal is not None and bal is not None and abs(abs(bal - prev_bal) - abs(amt)) < 0.01:
                    amt = round(bal - prev_bal, 2)
        if amt is None or amt == 0:
            issues.append(f"Row {i+1}: missing amount - skipped"); continue
        if not desc:
            desc = "UNKNOWN"
        clean.append({"date": d, "description": desc, "amount": round(amt, 2), "balance": bal, "source": (r.get("source") or source).strip()})
        prev_bal = bal if bal is not None else prev_bal
    # exact duplicate rows inside the same file (common in PDF page overlaps)
    seen, final = set(), []
    for c in clean:
        k = (c["date"], c["description"], c["amount"], c["balance"])
        if k in seen:
            issues.append(f"Exact repeat removed: {c['date']} {c['description']} {c['amount']}"); continue
        seen.add(k); final.append(c)
    return final, {"extracted": len(raw), "valid": len(final), "skipped": len(raw) - len(final), "issues": issues[:30]}

def ingest(filename, data, source=None):
    source = source or re.sub(r"\.(csv|pdf)$", "", filename, flags=re.I).replace("_", " ").title()
    if filename.lower().endswith(".pdf"):
        raw, method = extract_pdf(data, source)
    else:
        table = list(csv.reader(io.StringIO(data.decode("utf-8-sig", errors="ignore"))))
        raw, method = rows_from_table(table, source), "csv"
    rows, report = validate_and_clean(raw, source)
    report.update({"file": filename, "method": method, "source": source})
    return rows, report

def to_csv(rows):
    f = io.StringIO()
    w = csv.DictWriter(f, fieldnames=["date", "description", "amount", "balance", "source"], extrasaction="ignore")
    w.writeheader(); w.writerows(rows)
    return f.getvalue()
