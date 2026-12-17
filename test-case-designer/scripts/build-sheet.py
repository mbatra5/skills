#!/usr/bin/env python3
"""
build-sheet.py - create a test case sheet, or write execution results into one.

CSV needs only the Python standard library. XLSX output needs openpyxl; if it is not
installed the script prints the install command and stops. It never installs anything.

Create (execution columns empty):
  build-sheet.py create --cases cases.json --out ./search-filters-test-cases [--xlsx]
    cases.json: {"cases": [{"id", "category", "priority", "platform", "scenario": [lines] | "text", "notes"}],
                 "include": ["a11y-common", ...], "vars": {"page", "component"}, "exclude": [bank keys]}
    "include" pulls groups from ../references/case-bank.json; bank rows are numbered after explicit rows.
    Writes <out>.csv, plus <out>.xlsx with --xlsx.

Results (overwrite result cells for listed IDs only):
  build-sheet.py results --sheet ./search-filters-test-cases.csv --results results.json
    results.json: {"runDate", "environment", "build", "results": [{"id", "status", "actual", "browserSpecific"}]}
    Accepts a .csv or .xlsx sheet and updates the other format beside it if it exists.
"""
import argparse
import csv
import json
import os
import sys

BANK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "case-bank.json")
PREFIX = {"Author": "AUTH", "Functional": "FUNC", "UI": "UI", "UX": "UX", "Accessibility": "A11Y",
          "Negative": "NEG", "Edge": "EDGE", "Security": "SEC", "Performance": "PERF", "SEO": "SEO",
          "Analytics": "ANA", "API": "API"}
CATEGORY_ORDER = list(PREFIX)

DESIGN_COLS = ["ID", "Category", "Priority", "Platform", "Scenario", "Notes"]
EXEC_COLS = ["Status", "Actual result", "Run date", "Environment", "Build", "Browser-specific"]
COLUMNS = DESIGN_COLS + EXEC_COLS
WIDTHS = [10, 14, 10, 10, 80, 50, 14, 40, 12, 22, 12, 16]
WRAP_COLS = {"Scenario", "Notes", "Actual result"}
STATUSES = {"Pass": "C6EFCE", "Fail": "FFC7CE", "Code verified": "DDEBF7", "Blocked": "FFEB9C", "Not run": "F2F2F2"}
INSTALL_HINT = "openpyxl is not installed. XLSX output needs it. To install it yourself, run:\n  python3 -m pip install openpyxl\nCSV output works without it."


def openpyxl_or_exit():
    try:
        import openpyxl
        return openpyxl
    except ModuleNotFoundError:
        sys.exit(INSTALL_HINT)


def with_bank(spec):
    cases = list(spec["cases"])
    if not spec.get("include"):
        return cases
    with open(BANK, encoding="utf-8") as f:
        groups = json.load(f)["groups"]
    exclude, variables = set(spec.get("exclude", [])), spec.get("vars", {})
    next_no = {}
    for c in cases:
        prefix, _, no = c["id"].rpartition("-")
        next_no[prefix] = max(next_no.get(prefix, 0), int(no))

    def fill(text):
        for k, v in variables.items():
            text = text.replace("{" + k + "}", v)
        return text

    for name in spec["include"]:
        if name not in groups:
            sys.exit(f"unknown bank group: {name}")
        for b in groups[name]:
            if b["key"] in exclude:
                continue
            prefix = PREFIX[b["category"]]
            next_no[prefix] = next_no.get(prefix, 0) + 1
            cases.append({**b, "id": f"{prefix}-{next_no[prefix]:03d}",
                          "scenario": [fill(s) for s in b["scenario"]], "notes": fill(b.get("notes", ""))})
    return sorted(cases, key=lambda c: (CATEGORY_ORDER.index(c["category"]), int(c["id"].rpartition("-")[2])))


def to_rows(cases):
    rows, seen = [], set()
    for c in cases:
        if c["category"] not in PREFIX:
            sys.exit(f"unknown category for {c['id']}: {c['category']}")
        if c["id"] in seen:
            sys.exit(f"duplicate ID: {c['id']}")
        seen.add(c["id"])
        scenario = c["scenario"]
        if isinstance(scenario, list):
            scenario = "\n".join(scenario)
        rows.append([c["id"], c["category"], c["priority"], c["platform"], scenario, c.get("notes", "")] + [""] * len(EXEC_COLS))
    return rows


def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        data = list(csv.reader(f))
    if not data or data[0][: len(DESIGN_COLS)] != DESIGN_COLS:
        sys.exit(f"unexpected header in {path}")
    return [(r + [""] * len(COLUMNS))[: len(COLUMNS)] for r in data[1:]]


def write_csv(rows, path):
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f, quoting=csv.QUOTE_ALL)
        writer.writerow(COLUMNS)
        writer.writerows(rows)


def read_xlsx(path):
    wb = openpyxl_or_exit().load_workbook(path)
    ws = wb.active
    header = [c.value for c in ws[1]]
    if header[: len(DESIGN_COLS)] != DESIGN_COLS:
        sys.exit(f"unexpected header in {path}")
    return [[("" if v is None else v) for v in (list(r) + [None] * len(COLUMNS))[: len(COLUMNS)]]
            for r in ws.iter_rows(min_row=2, values_only=True)]


def write_xlsx(rows, path):
    openpyxl = openpyxl_or_exit()
    from openpyxl.styles import Alignment, Font, PatternFill
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Test cases"
    ws.append(COLUMNS)
    for r in rows:
        ws.append(r)
    for i, width in enumerate(WIDTHS, start=1):
        ws.column_dimensions[ws.cell(row=1, column=i).column_letter].width = width
        ws.cell(row=1, column=i).font = Font(bold=True)
    ws.freeze_panes = "A2"
    status_col = COLUMNS.index("Status")
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(wrap_text=COLUMNS[cell.column - 1] in WRAP_COLS, vertical="top")
        status = row[status_col].value
        if status in STATUSES:
            row[status_col].fill = PatternFill("solid", start_color=STATUSES[status])
    wb.save(path)


def create(args):
    with open(args.cases, encoding="utf-8") as f:
        rows = to_rows(with_bank(json.load(f)))
    out = os.path.expanduser(args.out)
    if args.xlsx:
        openpyxl_or_exit()
    write_csv(rows, out + ".csv")
    written = [out + ".csv"]
    if args.xlsx:
        write_xlsx(rows, out + ".xlsx")
        written.append(out + ".xlsx")
    print(f"{len(rows)} cases -> {', '.join(written)}")


def results(args):
    sheet = os.path.expanduser(args.sheet)
    base, ext = os.path.splitext(sheet)
    if ext not in (".csv", ".xlsx"):
        sys.exit("sheet must be .csv or .xlsx")
    with open(args.results, encoding="utf-8") as f:
        run = json.load(f)
    rows = read_csv(sheet) if ext == ".csv" else read_xlsx(sheet)

    index = {r[0]: r for r in rows}
    col = {name: COLUMNS.index(name) for name in EXEC_COLS}
    changed, unknown = [], []
    for res in run["results"]:
        if res["status"] not in STATUSES:
            sys.exit(f"invalid status for {res['id']}: {res['status']}")
        row = index.get(res["id"])
        if row is None:
            unknown.append(res["id"])
            continue
        before = row[col["Status"]]
        row[col["Status"]] = res["status"]
        row[col["Actual result"]] = res.get("actual", "")
        row[col["Run date"]] = res.get("runDate", run.get("runDate", ""))
        row[col["Environment"]] = res.get("environment", run.get("environment", ""))
        row[col["Build"]] = res.get("build", run.get("build", ""))
        row[col["Browser-specific"]] = res.get("browserSpecific", "")
        if before != res["status"]:
            changed.append(f"{res['id']}: {before or '(blank)'} -> {res['status']}")

    if ext == ".csv":
        write_csv(rows, sheet)
        if os.path.exists(base + ".xlsx"):
            write_xlsx(rows, base + ".xlsx")
    else:
        write_xlsx(rows, sheet)
        if os.path.exists(base + ".csv"):
            write_csv(rows, base + ".csv")

    counts = {}
    for r in rows:
        s = r[col["Status"]] or "(blank)"
        counts[s] = counts.get(s, 0) + 1
    print("Status counts:", ", ".join(f"{k} {v}" for k, v in sorted(counts.items())))
    print(f"Changed ({len(changed)}):", *changed, sep="\n  ")
    if unknown:
        print("Unknown IDs (not added):", ", ".join(unknown))


def main():
    p = argparse.ArgumentParser(description="Create a test case sheet or record results in one.")
    sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("create", help="create a sheet from a cases JSON file")
    c.add_argument("--cases", required=True)
    c.add_argument("--out", required=True, help="output path without extension")
    c.add_argument("--xlsx", action="store_true", help="also write XLSX (needs openpyxl)")
    r = sub.add_parser("results", help="write execution results into an existing sheet")
    r.add_argument("--sheet", required=True, help=".csv or .xlsx sheet")
    r.add_argument("--results", required=True)
    args = p.parse_args()
    create(args) if args.cmd == "create" else results(args)


if __name__ == "__main__":
    main()
