"""Merge a Google Sheets XLSX export into the existing per-issuer JSON database.

Requires openpyxl. The Google Sheet and its export are read-only.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone, timedelta
import hashlib
import json
from pathlib import Path
import re

from openpyxl import load_workbook


WIB = timezone(timedelta(hours=7))
ID = "1Ca-SfSUwGMyfWQrxwYhGqWS530FuuF5OKir44UjcJW0"
URL = f"https://docs.google.com/spreadsheets/d/{ID}/edit"
PROFILE_FIELDS = (
    "Symbol", "longName", "sector", "industry", "longBusinessSummary", "website",
    "fullTimeEmployees", "address1", "address2", "city", "state", "zip", "country",
    "phone", "fax", "currency", "financialCurrency", "irWebsite", "governanceEpochDate",
    "auditRisk", "boardRisk", "compensationRisk", "shareHolderRightsRisk", "overallRisk",
)


def timestamp(value, zone):
    if not value:
        return datetime.min.replace(tzinfo=timezone.utc)
    parsed = datetime.fromisoformat(value)
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=zone)


def clean(value):
    return value.isoformat() if isinstance(value, datetime) else value


def rows(sheet, first_column):
    contents = iter(sheet.values)
    header = next(contents)
    if header[0] != first_column:
        raise ValueError(f"Unexpected header in {sheet.title}")
    for line, row in enumerate(contents, 2):
        if row and row[0] is not None:
            yield line, dict(zip(header, map(clean, row)))


def ticker(value):
    code = ("TRUE" if value is True else str(value)).removesuffix(".JK")
    if not re.fullmatch(r"[A-Z][A-Z0-9]{2,5}", code):
        raise ValueError(f"Unexpected issuer code {code!r}")
    return code


def write_json(path, payload):
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def import_sheet(workbook, folder, manifest, source):
    stats = Counter()
    staged = {}
    issuers = {entry["code"]: entry for entry in manifest["companies"]}

    def load_record(code):
        path = folder / (code + ".json")
        return staged[code] if code in staged else json.loads(path.read_text(encoding="utf-8"))

    for line, values in rows(workbook["Sheet1"], "Kode Saham"):
        if not str(values.get("Sumber") or "").startswith("https://stockanalysis.com/"):
            continue
        stats["fundamentalRows"] += 1
        code = ticker(values["Kode Saham"])
        if code not in issuers:
            stats["outsideUniverse"] += 1
            continue
        record = load_record(code)
        current = record["fundamental"] or {}
        old_values = current.get("values", {})
        old_date = timestamp(old_values.get("Diambil pada (WIB)"), WIB)
        new_date = timestamp(values.get("Diambil pada (WIB)"), WIB)
        if values == old_values:
            stats["fundamentalMatched"] += 1
        elif new_date >= old_date:
            record["fundamental"] = {"values": values, "sourceFile": source, "sheet": "Sheet1", "row": line}
            staged[code] = record
            stats["fundamentalUpdated"] += 1
        else:
            stats["newerFundamentalRetained"] += 1

    for _, values in rows(workbook["Yahoo Profile"], "Symbol"):
        stats["profileRows"] += 1
        if values.get("Profile status") != "OK":
            stats["unavailableProfiles"] += 1
            continue
        if not values.get("longName"):
            raise ValueError(f"Missing company identity for {values['Symbol']}")
        code = ticker(values["Symbol"])
        if code not in issuers:
            stats["outsideUniverse"] += 1
            continue
        record = load_record(code)
        saved = record["profile"] or {}
        old_date = timestamp(saved.get("RetrievedUTC"), timezone.utc)
        new_date = timestamp(values.get("Retrieved UTC"), timezone.utc)
        if new_date <= old_date:
            stats["newerProfileRetained"] += 1
            continue
        incoming = {key: values[key] for key in PROFILE_FIELDS if values.get(key) not in (None, "")}
        record["profile"] = {
            **saved, **incoming, "Source": values.get("Source"),
            "RetrievedUTC": values.get("Retrieved UTC"), "ProfileStatus": values["Profile status"],
        }
        officers = json.loads(values.get("companyOfficers") or "[]")
        if officers:
            record["officers"] = [
                {"Name": officer["name"], "Title": officer.get("title"), "Source": values.get("Source"),
                 "RetrievedUTC": values.get("Retrieved UTC")}
                for officer in officers if officer.get("name")
            ]
        staged[code] = record
        stats["profilesUpdated"] += 1

    if not stats["fundamentalRows"] or not stats["profileRows"]:
        raise ValueError("Expected issuer data on both tabs")
    for code, record in staged.items():
        entry = issuers[code]
        original = json.loads((folder / (code + ".json")).read_text(encoding="utf-8"))
        for count, key in (("fundamentalCompanies", "fundamental"), ("profileCompanies", "profile")):
            manifest["counts"][count] += int(bool(record[key])) - int(bool(original[key]))
        manifest["counts"]["officers"] += len(record["officers"]) - len(original["officers"])
        entry["hasFundamental"] = bool(record["fundamental"])
        entry["hasProfile"] = bool(record["profile"])
        if record["profile"]:
            entry["industry"] = record["profile"].get("industry") or entry["industry"]
        write_json(folder / (code + ".json"), record)
    return stats


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--database", type=Path, default=Path("dist/data/fundamentals"))
    parser.add_argument("--sheet-version", help="Modification timestamp reported by Google Drive")
    args = parser.parse_args()
    path = args.database / "index.json"
    manifest = json.loads(path.read_text(encoding="utf-8"))
    workbook = load_workbook(args.workbook, read_only=True, data_only=True)
    try:
        stats = import_sheet(workbook, args.database, manifest, "fundamental-stocks data (Google Sheets)")
    finally:
        workbook.close()
    manifest["googleSheetImport"] = {
        "url": URL,
        "sheetModifiedUTC": args.sheet_version,
        "exportSha256": hashlib.sha256(args.workbook.read_bytes()).hexdigest(),
        "stats": stats,
    }
    write_json(path, manifest)
    print(json.dumps(stats, sort_keys=True))


if __name__ == "__main__":
    main()
