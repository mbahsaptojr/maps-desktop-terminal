"""Build dist/market-universe.js from 'fundamental-stocks data.xlsx' (Sheet1).

The workbook becomes the app's price reference and list of every available stock.
It uses only the Python standard library (an .xlsx file is a ZIP of XML parts), so
no package install is needed. The source file is never modified.

Usage:
    python3 tools/import-market-universe.py --input "/path/to/fundamental-stocks data.xlsx"

Normalisation (also written into the output 'notes'):
  - Ticker TRUE is stored by Excel as a Boolean cell; it is restored to the ticker.
  - Rows without a StockAnalysis quote URL or price are source notes, not companies.
  - ROE, dividend yield and price change are fractional ratios in the workbook
    despite percent-labelled headers; they are kept as fractions here.
  - Industries are grouped into the app's sector taxonomy (SECTOR_RULES below).
"""
import argparse, datetime, hashlib, json, re, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
COLUMNS = {  # output field -> workbook header
    'code': 'Kode Saham', 'name': 'Nama Emiten', 'industry': 'Industri', 'price': 'Harga (IDR)',
    'change': 'Perubahan Harga (%)', 'volume': 'Volume (saham)', 'marketCap': 'Kapitalisasi Pasar (IDR)',
    'pe': 'PER (x)', 'pb': 'PBV (x)', 'roe': 'ROE (%)', 'dividendYield': 'Dividend Yield (%)',
    'revenueTTM': 'Pendapatan TTM (IDR)', 'netIncomeTTM': 'Laba Bersih TTM (IDR)', 'epsTTM': 'EPS TTM (IDR)',
    'debtToEquity': 'Debt / Equity (x)', 'retrieved': 'Diambil pada (WIB)'}
FIELDS = ['code', 'name', 'sector', 'industry', 'price', 'change', 'volume', 'marketCap', 'pe', 'pb', 'roe',
          'dividendYield', 'revenueTTM', 'netIncomeTTM', 'epsTTM', 'debtToEquity']
# First matching rule wins; patterns are matched against the lower-cased industry.
SECTOR_RULES = [
    ('Banking', r'^banks'),
    ('Financials', r'insurance|capital markets|asset management|credit services|financial|shell compan|conglomerate'),
    ('Energy', r'coal|oil|gas|uranium|solar|energy'),
    ('Materials', r'gold|silver|copper|aluminum|steel|metal|mining|chemical|paper|lumber|building materials|packaging|agricultural inputs|coking'),
    ('Property', r'real estate|reit'),
    ('Infrastructure', r'utilities|engineering & construction|infrastructure|telecom|waste'),
    ('Transportation', r'airline|airport|marine|shipping|trucking|railroad|integrated freight|logistics|transport'),
    ('Technology', r'software|internet|information technology|electronic|semiconductor|communication equipment|computer|scientific & technical'),
    ('Healthcare', r'drug|medical|health|pharma|biotech|diagnostics'),
    ('Media', r'entertainment|advertising|broadcasting|publishing|gambling'),
    ('Retail', r'retail|department store|apparel|footwear|luxury|specialty|auto & truck dealer|home improvement'),
    ('Consumer', r'food|beverage|tobacco|household|personal products|farm products|grocery|confection|restaurant|lodging|resort|leisure|travel|education|personal services|auto|recreational|furnishings'),
    ('Industrials', r'.'),
]

def sector_of(industry):
    s = (industry or '').lower()
    if not s: return 'Other'
    for name, pattern in SECTOR_RULES:
        if re.search(pattern, s): return name
    return 'Other'

def read_sheet(path, wanted='Sheet1'):
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            shared.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    wb = ET.fromstring(z.read('xl/workbook.xml'))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    target = None
    for s in wb.find('m:sheets', NS):
        if s.get('name') == wanted:
            target = rels[s.get('{%s}id' % NS['r'])].lstrip('/')
            target = target if target.startswith('xl/') else 'xl/' + target
    if not target: raise SystemExit(f'Sheet {wanted!r} not found')
    def col(ref):
        n = 0
        for ch in re.match(r'[A-Z]+', ref).group(0): n = n * 26 + ord(ch) - 64
        return n - 1
    for row in ET.fromstring(z.read(target)).iter('{%s}row' % NS['m']):
        cells = {}
        for c in row.findall('m:c', NS):
            t, v = c.get('t'), c.find('m:v', NS)
            val = v.text if v is not None else None
            if t == 's' and val is not None: val = shared[int(val)]
            elif t == 'inlineStr': val = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
            elif t == 'b': val = val == '1'
            elif val is not None:
                try: val = float(val)
                except ValueError: pass
            cells[col(c.get('r'))] = val
        if cells: yield [cells.get(i) for i in range(max(cells) + 1)]

def excel_wib(serial):
    # Workbook timestamps are Excel serial days in WIB (UTC+7).
    dt = datetime.datetime(1899, 12, 30) + datetime.timedelta(days=serial)
    return dt.replace(microsecond=0).isoformat() + '+07:00'

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--input', type=Path, required=True)
    ap.add_argument('--output', type=Path, default=Path('dist/market-universe.js'))
    args = ap.parse_args()
    digest = hashlib.sha256(args.input.read_bytes()).hexdigest()
    rows = list(read_sheet(args.input))
    header = rows[0]; idx = {h: i for i, h in enumerate(header)}
    missing = [h for h in COLUMNS.values() if h not in idx]
    if missing: raise SystemExit('Missing columns: ' + ', '.join(missing))
    out, skipped, seen, latest = [], 0, set(), 0.0
    for raw in rows[1:]:
        raw = raw + [None] * (len(header) - len(raw))
        get = lambda f: raw[idx[COLUMNS[f]]]
        code = 'TRUE' if get('code') is True else str(get('code') or '').strip().removesuffix('.JK')
        src = raw[idx['Sumber']] if 'Sumber' in idx else ''
        price = get('price')
        if not re.fullmatch(r'[A-Z][A-Z0-9]{2,5}', code) or not isinstance(price, float) or price <= 0 or not str(src or '').startswith('https://stockanalysis.com/'):
            skipped += 1; continue
        if code in seen: raise SystemExit('Duplicate ticker ' + code)
        seen.add(code)
        if isinstance(get('retrieved'), float): latest = max(latest, get('retrieved'))
        rec = {'code': code, 'name': str(get('name') or code).strip(), 'industry': get('industry') or None,
               'sector': sector_of(get('industry'))}
        for f in ['price', 'change', 'volume', 'marketCap', 'pe', 'pb', 'roe', 'dividendYield', 'revenueTTM', 'netIncomeTTM', 'epsTTM', 'debtToEquity']:
            v = get(f)
            rec[f] = (round(v, 6) if isinstance(v, float) else None)
        rec['price'] = int(round(rec['price']))
        if rec['volume'] is not None: rec['volume'] = int(round(rec['volume']))
        out.append([rec[f] for f in FIELDS])
    out.sort(key=lambda r: r[0])
    sectors = {}
    for r in out: sectors[r[2]] = sectors.get(r[2], 0) + 1
    payload = {
        'schemaVersion': 1,
        'source': 'StockAnalysis.com via fundamental-stocks data.xlsx',
        'sourceFile': args.input.name, 'sourceSha256': digest,
        'retrievedAt': excel_wib(latest) if latest else None,
        'count': len(out), 'skippedRows': skipped, 'sectors': dict(sorted(sectors.items())),
        'fields': FIELDS,
        'notes': ['Frozen export-time values; not a live or delayed feed.',
                  'change, roe and dividendYield are fractional ratios (0.0282 = 2.82%).',
                  'Previous close is derived as price / (1 + change); open/high/low are not in the source.',
                  'Ticker TRUE is restored from an Excel Boolean cell.',
                  'Sectors are grouped from the source industry by tools/import-market-universe.py.'],
        'rows': out,
    }
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    args.output.write_text("'use strict';\n// Generated by tools/import-market-universe.py. Do not edit by hand.\n"
                           'window.MAPS_MARKET_UNIVERSE=' + body + ';\n', encoding='utf-8')
    print(f'Wrote {args.output}: {len(out)} stocks, {skipped} skipped rows, sectors {sectors}')

if __name__ == '__main__':
    main()
