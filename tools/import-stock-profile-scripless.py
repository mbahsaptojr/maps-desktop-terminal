"""Normalize the KSEI type and classification workbooks to the Stock Profile JSON.

Run with Python and openpyxl: python3 tools/import-stock-profile-scripless.py TYPE.xlsx CLASSIFICATION.xlsx
"""
import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re

from openpyxl import load_workbook


REGIONS = ("domestic", "foreign")


def read_sheet(path):
    with path.open("rb") as file:
        workbook = load_workbook(file, read_only=True, data_only=True)
        try:
            return list(workbook.worksheets[0].values)
        finally:
            workbook.close()


def parse_rows(rows, offsets, parse):
    records = {}
    for row_number, row in enumerate(rows, start=5):
        date, code = row[:2]
        if not isinstance(date, datetime) or not isinstance(code, str) or not re.fullmatch(r"[A-Z0-9]{3,8}", code):
            raise ValueError(f"Invalid date or stock code at row {row_number}")
        for index in offsets:
            if type(row[index]) is not int or row[index] < 0:
                raise ValueError(f"{code} row {row_number}: expected whole, nonnegative shares in column {index + 1}")
        date = date.date().isoformat()
        snapshots = records.setdefault(code, {})
        if date in snapshots:
            raise ValueError(f"Duplicate snapshot {code} {date}")
        snapshots[date] = parse(row)
    return records


def read_types(path):
    _, groups, types, thresholds, *rows = read_sheet(path)
    if groups[:4] != ("DATE", "STOCK_CODE", "NUMBER_OF_SHARES", "DOMESTIC") or groups[21] != "FOREIGN" or groups[39] != "TOTAL SCRIPLESS":
        raise ValueError("Unrecognized investor type workbook header")
    if thresholds[3:39] != ("<5%", ">=5%") * 18 or types[3:21] != types[21:39]:
        raise ValueError("Unrecognized investor type or ownership threshold columns")
    labels = list(types[3:21:2])
    records = parse_rows(rows, range(2, 40), lambda row: {
        "listedShares": row[2], "scriplessShares": row[39],
        "types": {region: row[start:start + 18] for region, start in zip(REGIONS, (3, 21))},
    })
    return labels, records


def read_classes(path):
    header, *rows = read_sheet(path)[3:]
    groups = [tuple(label.removeprefix(prefix) for label in header[start:end])
              for prefix, start, end in (("Local_", 3, 42), ("Foreign_", 42, 81))]
    if (header[:3] != ("DATE", "SHARE_CODE", "ISSUER_NAME") or header[81] != "Total Scripless"
            or groups[0] != groups[1]):
        raise ValueError("Unrecognized investor classification workbook header")
    records = parse_rows(rows, range(3, 82), lambda row: {
        "issuerName": row[2], "scriplessShares": row[81],
        "classifications": {region: row[start:start + 39] for region, start in zip(REGIONS, (3, 42))},
    })
    return groups[0], records


def totals(values):
    return tuple(sum(values[region]) for region in REGIONS)


def merge(types, classifications):
    stocks = {}
    reconciled = 0
    for code in sorted(types.keys() | classifications.keys()):
        type_rows = types.get(code, {})
        class_rows = classifications.get(code, {})
        snapshots = []
        for date in sorted(type_rows.keys() | class_rows.keys()):
            by_type = type_rows.get(date, {})
            by_class = class_rows.get(date, {})
            type_total = totals(by_type["types"]) if by_type else None
            class_total = totals(by_class["classifications"]) if by_class else None
            for record, subtotal in ((by_type, type_total), (by_class, class_total)):
                if record and sum(subtotal) != record["scriplessShares"]:
                    raise ValueError(f"{code} {date}: regional totals do not match total scripless shares")
            if type_total is not None and class_total is not None:
                if type_total != class_total:
                    raise ValueError(f"{code} {date}: workbook totals disagree by region")
                reconciled += 1
            snapshots.append({
                "date": date, **by_type, **by_class,
                **dict(zip(REGIONS, class_total if class_total is not None else type_total)),
            })
        stocks[code] = snapshots
    return stocks, reconciled


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("type_workbook", type=Path)
    parser.add_argument("classification_workbook", type=Path)
    parser.add_argument("--output", type=Path, default=Path("dist/data/stock-profile-scripless.json"))
    args = parser.parse_args()
    type_labels, types = read_types(args.type_workbook)
    class_labels, classifications = read_classes(args.classification_workbook)
    stocks, reconciled = merge(types, classifications)
    files = (args.type_workbook, args.classification_workbook)
    payload = {
        "schema": 1,
        "sources": {key: {"file": path.name, "sha256": sha256(path.read_bytes()).hexdigest()}
                    for key, path in zip(("types", "classifications"), files)},
        "typeLabels": type_labels,
        "typeThresholds": ["<5%", ">=5%"],
        "classificationLabels": class_labels,
        "stocks": stocks,
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(stocks)} stock codes, {reconciled} matching snapshots across both workbooks")


if __name__ == "__main__":
    main()
