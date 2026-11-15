"""Build dist/data/shareholders.json from the KSEI-style >1% shareholder CSV.

Input columns: date, share_code, issuer_name, investor_name, investor_type, local_foreign,
nationality, domicile, holdings_scripless, holdings_scrip, total_holding_shares, percentage.

Output (loaded on demand by the Research "Pemegang saham" tab):
  investors  [name, type, L/A, nationality, domicile, listedCode|null]
  stocks     {CODE: {name, rows: [[investorIndex, totalShares, percent, scripless, scrip], ...]}}
Investors whose name matches a listed issuer (after removing PT/Tbk/Persero/punctuation)
carry that issuer's code, so the app can draw group and cross-holding links.
Standard library only. The source file is never modified.

Usage:
    python3 tools/import-shareholders.py --input "/path/to/kepemilikan_saham_20260227.csv"
"""
import argparse, csv, datetime, hashlib, json, re
from pathlib import Path

TYPES = {'CP': 'Korporasi', 'ID': 'Individu', 'IB': 'Lembaga keuangan', 'MF': 'Reksa dana', 'SC': 'Perusahaan efek',
         'IS': 'Asuransi', 'PF': 'Dana pensiun', 'FD': 'Yayasan', 'OT': 'Lainnya', '': 'Tidak diklasifikasi'}

def norm(s):
    s = re.sub(r'\(PERSERO\)|\bPT\b|\bTBK\b|\bPERSERO\b|[.,()]', ' ', s.upper())
    return ' '.join(s.split())

def as_int(v):
    v = (v or '').strip()
    return int(float(v)) if v else 0

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--input', type=Path, required=True)
    ap.add_argument('--output', type=Path, default=Path('dist/data/shareholders.json'))
    args = ap.parse_args()
    raw = args.input.read_bytes()
    rows = list(csv.DictReader(raw.decode('utf-8-sig').splitlines()))
    need = {'date', 'share_code', 'issuer_name', 'investor_name', 'investor_type', 'local_foreign', 'nationality',
            'domicile', 'holdings_scripless', 'holdings_scrip', 'total_holding_shares', 'percentage'}
    if not rows or not need <= set(rows[0]): raise SystemExit('Missing columns: ' + ', '.join(sorted(need - set(rows[0] if rows else []))))
    dates = {r['date'] for r in rows}
    if len(dates) != 1: raise SystemExit(f'Expected one snapshot date, found {sorted(dates)}')
    date = datetime.datetime.strptime(dates.pop(), '%d-%b-%Y').date().isoformat()
    issuers = {}
    for r in rows: issuers.setdefault(norm(r['issuer_name']), r['share_code'].strip())
    investors, inv_index, stocks, mismatches = [], {}, {}, []
    for r in rows:
        code = r['share_code'].strip()
        if not re.fullmatch(r'[A-Z][A-Z0-9]{2,5}', code): raise SystemExit(f'Invalid share code {code!r}')
        t = r['investor_type'].strip()
        if t not in TYPES: raise SystemExit(f'Unknown investor type {t!r}')
        lf = r['local_foreign'].strip()
        if lf not in ('L', 'A', ''): raise SystemExit(f'Unknown local/foreign flag {lf!r}')
        name = ' '.join(r['investor_name'].split())
        key = (name, t, lf, r['nationality'].strip(), r['domicile'].strip())
        if key not in inv_index:
            listed = issuers.get(norm(name))
            inv_index[key] = len(investors)
            investors.append([*key, listed])
        total, pct = as_int(r['total_holding_shares']), float(r['percentage'])
        scripless, scrip = as_int(r['holdings_scripless']), as_int(r['holdings_scrip'])
        if scripless + scrip != total:  # kept as reported; the stated total is used everywhere
            mismatches.append(f'{code} · {name}: scripless {scripless:,} + scrip {scrip:,} ≠ total {total:,} (total dipakai)')
        if not 0 < pct <= 100: raise SystemExit(f'{code} {name}: percentage {pct} out of range')
        s = stocks.setdefault(code, {'name': ' '.join(r['issuer_name'].split()), 'rows': []})
        s['rows'].append([inv_index[key], total, pct, scripless, scrip])
    for code, s in stocks.items():
        s['rows'].sort(key=lambda x: -x[2])
        if sum(x[2] for x in s['rows']) > 100.05: raise SystemExit(f'{code}: percentages exceed 100%')
    payload = {'schema': 1, 'date': date, 'source': 'Kepemilikan saham di atas 1% (format KSEI)',
               'sourceFile': args.input.name, 'sourceSha256': hashlib.sha256(raw).hexdigest(), 'threshold': 1,
               'types': TYPES, 'fields': {'investor': ['name', 'type', 'localForeign', 'nationality', 'domicile', 'listedCode'],
                                          'row': ['investor', 'totalShares', 'percent', 'scripless', 'scrip']},
               'notes': ['Hanya pemegang ≥1% yang dilaporkan; sisa persentase = publik/di bawah 1%.'] + mismatches,
               'investors': investors, 'stocks': dict(sorted(stocks.items()))}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    linked = sum(1 for i in investors if i[5])
    print(f'Wrote {args.output}: {len(stocks)} stocks, {len(rows)} holdings, {len(investors)} investors ({linked} are listed issuers), date {date}')

if __name__ == '__main__':
    main()
