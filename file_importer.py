import csv
import io
import json
import re


def _normalize_row(row):
    """Normalize a dict-like row from CSV/Excel/JSON into a standard question dict."""
    lower = {str(k).strip().lower(): v for k, v in row.items() if k is not None}
    q = str(lower.get("question") or lower.get("q") or "").strip()
    if not q:
        return None
    qtype = str(lower.get("qtype") or lower.get("type") or "").strip().lower()
    op1 = str(lower.get("op1") or lower.get("a") or "").strip() or None
    op2 = str(lower.get("op2") or lower.get("b") or "").strip() or None
    op3 = str(lower.get("op3") or lower.get("c") or "").strip() or None
    op4 = str(lower.get("op4") or lower.get("d") or "").strip() or None
    ans = str(lower.get("answer") or lower.get("ans") or "").strip() or None

    if not qtype:
        qtype = "mcq" if (op1 and op2) else "short"
    if qtype not in ("mcq", "short", "long", "essay"):
        qtype = "mcq"

    try:
        marks = int(lower.get("marks") or (1 if qtype == "mcq" else 2))
    except (ValueError, TypeError):
        marks = 1

    return {
        "question": q,
        "op1": op1 if qtype == "mcq" else None,
        "op2": op2 if qtype == "mcq" else None,
        "op3": op3 if qtype == "mcq" else None,
        "op4": op4 if qtype == "mcq" else None,
        "answer": ans if qtype == "mcq" else None,
        "qtype": qtype,
        "marks": marks,
        "subject": str(lower.get("subject") or "General").strip(),
        "topic": str(lower.get("topic") or "").strip(),
        "explanation": str(lower.get("explanation") or "").strip(),
        "choice_group": str(lower.get("choice_group") or "").strip() or None,
    }


def parse_questions_from_text(text, default_subject="General"):
    """Parse numbered exam questions (with optional A/B choices and (a)-(d) MCQ options) from raw text."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    blocks = []
    q_header_re = re.compile(r"^(\d+)\.\s*(?:([AB])\.\s*)?(.+)$")
    marks_re = re.compile(r"\((\d+)\)\s*$")

    current = None
    for ln in lines:
        if ln.startswith("— OR") or ln.startswith("SECTION"):
            continue
        m = q_header_re.match(ln)
        if m:
            if current:
                blocks.append(current)
            qnum, ab, body = m.group(1), m.group(2), m.group(3)
            marks = None
            mm = marks_re.search(body)
            if mm:
                marks = int(mm.group(1))
                body = body[: mm.start()].strip()
            current = {
                "qnum": qnum,
                "choice_group": f"Q{qnum}" if ab else None,
                "lines": [f"{ab}. {body}" if ab else body],
                "marks": marks,
            }
        elif current:
            current["lines"].append(ln)
    if current:
        blocks.append(current)

    results = []
    opt_re = re.compile(r"\(([a-d])\)\s*([^\(\n]+?)(?=\s*\([a-d]\)|$)", re.IGNORECASE)
    for b in blocks:
        full_text = "\n".join(b["lines"]).strip()
        opts = opt_re.findall(full_text)
        if len(opts) >= 2:
            # Strip options from question text
            first_opt_idx = full_text.lower().find("(a)")
            qtext = full_text[:first_opt_idx].strip() if first_opt_idx != -1 else full_text
            opt_map = {k.lower(): v.strip() for k, v in opts}
            marks = b["marks"] or 1
            results.append({
                "question": qtext,
                "op1": opt_map.get("a"),
                "op2": opt_map.get("b"),
                "op3": opt_map.get("c"),
                "op4": opt_map.get("d"),
                "answer": opt_map.get("a"),
                "qtype": "mcq",
                "marks": marks,
                "subject": default_subject,
                "topic": "",
                "explanation": "",
                "choice_group": b["choice_group"],
            })
        else:
            marks = b["marks"] or 2
            qtype = "long" if marks >= 4 else "short"
            results.append({
                "question": full_text,
                "op1": None, "op2": None, "op3": None, "op4": None, "answer": None,
                "qtype": qtype,
                "marks": marks,
                "subject": default_subject,
                "topic": "",
                "explanation": "",
                "choice_group": b["choice_group"],
            })
    return results


def parse_questions_from_file(filename, raw_bytes, default_subject="General"):
    """Convert CSV, Excel (.xlsx/.xls), JSON, DOCX, PDF, or TXT into normalized question dicts."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "txt"

    if ext in ("csv", "tsv"):
        text = raw_bytes.decode("utf-8-sig", errors="replace")
        delim = "\t" if ext == "tsv" else ","
        reader = csv.DictReader(io.StringIO(text), delimiter=delim)
        return [q for r in reader if (q := _normalize_row(r))]

    if ext in ("xlsx", "xls"):
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True)
        ws = wb.active
        rows = list(ws.iter_rows(values_only=True))
        if not rows:
            return []
        headers = [str(h or "").strip() for h in rows[0]]
        out = []
        for r in rows[1:]:
            row_dict = dict(zip(headers, r))
            if (q := _normalize_row(row_dict)):
                out.append(q)
        return out

    if ext == "json":
        data = json.loads(raw_bytes.decode("utf-8-sig", errors="replace"))
        if isinstance(data, dict):
            data = data.get("questions", [])
        return [q for r in data if isinstance(r, dict) and (q := _normalize_row(r))]

    if ext == "docx":
        import docx
        doc = docx.Document(io.BytesIO(raw_bytes))
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        for tbl in doc.tables:
            for row in tbl.rows:
                parts.append(" | ".join(c.text.strip() for c in row.cells))
        return parse_questions_from_text("\n".join(parts), default_subject=default_subject)

    if ext == "pdf":
        import pymupdf
        doc = pymupdf.open(stream=raw_bytes, filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
        return parse_questions_from_text(text, default_subject=default_subject)

    # Fallback: .txt or unknown text format
    text = raw_bytes.decode("utf-8-sig", errors="replace")
    return parse_questions_from_text(text, default_subject=default_subject)

