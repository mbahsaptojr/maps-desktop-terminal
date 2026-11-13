"""Read the supplied workbooks/ZIP into static, per-company application data.

Sources are never modified. Monetary currencies/units, raw CSV decimals, real
zeroes and explicitly null source positions remain distinct.
Requires openpyxl for read-only XLSX access; uses Python's standard library otherwise.
"""
import argparse, collections, csv, hashlib, io, json, math, re, zipfile
from pathlib import Path
import openpyxl

parser=argparse.ArgumentParser()
parser.add_argument('--input-dir',type=Path,required=True)
parser.add_argument('--output-dir',type=Path,default=Path('dist/data/fundamentals'))
args=parser.parse_args()
out=args.output_dir;out.mkdir(parents=True,exist_ok=True)
companies={}; counts=collections.Counter(); blocks={};source_notes=[]
def code(value):
    # Excel serialized ticker TRUE as a Boolean in the supplied workbook.
    c=('TRUE' if value is True else str(value or '')).strip().removesuffix('.JK')
    if not re.fullmatch(r'[A-Z][A-Z0-9]{2,5}',c):raise ValueError('Invalid symbol: '+c)
    return c
def company(symbol):
    c=code(symbol)
    return companies.setdefault(c,{'code':c,'profile':None,'fundamental':None,'market':None,'reports':{},'availability':[],'officers':[],'events':[],'ttmWeb':[]})
def clean(v):
    if isinstance(v,float) and not math.isfinite(v):return None
    if hasattr(v,'isoformat'):return v.isoformat()
    return v
def write(path,value):path.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
def workbook_rows(sheet,header):
    return [dict(zip(header,[clean(v) for v in row])) for row in sheet.iter_rows(min_row=2,values_only=True) if row and row[0]]
names=['fundamental-stocks data.xlsx','INDONESIA-CAPITAL-MARKET.xlsx','STOCK-PROFILE.zip']
sources=[{'file':n,'sha256':hashlib.file_digest((args.input_dir/n).open('rb'),'sha256').hexdigest()} for n in names]
book=openpyxl.load_workbook(args.input_dir/names[0],read_only=True,data_only=True)
sheet=book['Sheet1'];header=next(sheet.iter_rows(values_only=True))
for i,row in enumerate(sheet.iter_rows(min_row=2,values_only=True),2):
    if not row or not row[0]:continue
    if len(row)<16 or not str(row[15] or '').startswith('https://stockanalysis.com/'):
        source_notes.append([clean(v) for v in row if v is not None]);continue
    obj=dict(zip(header,[clean(v) for v in row]));record=company(row[0]);record['name']=row[1]
    record['fundamental']={'values':obj,'sourceFile':names[0],'sheet':'Sheet1','row':i}
    counts['fundamentalCompanies']+=1
book.close()
market=openpyxl.load_workbook(args.input_dir/names[1],read_only=True,data_only=True)
for sheetname in ['Semua Saham IDX','Saham IDX']:
    s=market[sheetname];header=next(s.iter_rows(min_row=4,max_row=4,values_only=True))
    for i,row in enumerate(s.iter_rows(min_row=5,values_only=True),5):
        if not row or not row[0]:continue
        record=company(row[0]);record.setdefault('name',row[1]);obj=dict(zip(header,[clean(v) for v in row]))
        record['market']={'values':obj,'sourceFile':names[1],'sheet':sheetname,'row':i}
s=market['Corporate Action'];header=next(s.iter_rows(min_row=4,max_row=4,values_only=True))
for i,row in enumerate(s.iter_rows(min_row=5,values_only=True),5):
    if not row or not row[0]:continue
    company(row[0])['events'].append({'values':dict(zip(header,[clean(v) for v in row])),'sheet':'Corporate Action','row':i,'sourceFile':names[1]});counts['corporateEvents']+=1
market.close()
def statement(value):
    v=value.lower()
    return 'income' if 'income' in v else 'balance' if 'balance' in v else 'cashflow' if 'cash' in v else v
def block(symbol,kind,frequency):
    key=(code(symbol),statement(kind),frequency.lower())
    return blocks.setdefault(key,{'cells':{},'nulls':set(),'units':{},'currency':None,'source':None,'retrieved':None,'sourceFile':None})
with zipfile.ZipFile(args.input_dir/names[2]) as archive:
    def rows(name):return csv.DictReader(io.TextIOWrapper(archive.open('STOCK-PROFILE/'+name),encoding='utf-8-sig',newline=''))
    verification=json.loads(archive.read('STOCK-PROFILE/Verification_Summary.json'))
    for row in rows('Yahoo_Profile.csv'):
        r=company(row['Symbol']);r['profile']=row;r['name']=row['longName'] or r.get('name',r['code']);counts['profileCompanies']+=1
    for row in rows('Yahoo_Officers.csv'):
        company(row['Symbol'])['officers'].append({k:row[k] for k in ['Name','Title','Source','RetrievedUTC']});counts['officers']+=1
    for row in rows('Yahoo_Report_Availability.csv'):
        company(row['Symbol'])['availability'].append(row)
    for kind in ['Income','Balance','Cashflow']:
        for freq in ['Annual','Quarterly']:
            name='Yahoo_'+kind+'_'+freq+'.csv';total=0
            for row in rows(name):
                company(row['Symbol']);b=block(row['Symbol'],kind,freq);key=(row['YahooMetric'],row['PeriodEnd'])
                if key in b['cells']:raise ValueError('Duplicate statement cell')
                # Validate numerics, preserve their exact source spelling in JSON.
                if not math.isfinite(float(row['Value'])):raise ValueError('Non-finite statement value')
                b['cells'][key]=row['Value'];b['units'][row['YahooMetric']]=row['ValueUnit']
                b.update(currency=row['FinancialCurrency'],source=row['Source'],retrieved=row['RetrievedUTC'],sourceFile=name)
                total+=1
            counts['numericValues']+=total
            if total!=verification['financial_file_rows'][name]:raise ValueError('Row count mismatch: '+name)
    for row in rows('Yahoo_Null_Positions.csv'):
        b=block(row['Symbol'],row['Statement'],row['Frequency']);key=(row['YahooMetric'],row['PeriodEnd'])
        if key in b['cells']:raise ValueError('Numeric/null source conflict')
        b['nulls'].add(key);counts['nullPositions']+=1
    for row in rows('Yahoo_TTM_Web.csv'):company(row['Symbol'])['ttmWeb'].append(row);counts['ttmWebValues']+=1
for (c,kind,freq),b in blocks.items():
    keys=set(b['cells'])|b['nulls'];periods=sorted({p for _,p in keys},reverse=True);metrics=sorted({m for m,_ in keys})
    if not keys:continue
    report={'periods':periods,'currency':b['currency'],'source':b['source'],'retrieved':b['retrieved'],'sourceFile':b['sourceFile'],'rows':[]}
    for metric in metrics:
        report['rows'].append({'key':metric,'unit':b['units'].get(metric),'values':[b['cells'].get((metric,p)) for p in periods],'nulls':[i for i,p in enumerate(periods) if (metric,p) in b['nulls']]})
    company(c)['reports'][kind+'-'+freq]=report
if counts['numericValues']!=verification['numeric_values'] or counts['nullPositions']!=verification['null_source_positions']:raise ValueError('Source reconciliation failed')
summary=[]
for c,r in sorted(companies.items()):
    summary.append({'code':c,'name':r.get('name',c),'industry':r['profile']['industry'] if r['profile'] else (r['fundamental']['values'].get('Industri') if r['fundamental'] else None),'hasFundamental':r['fundamental'] is not None,'hasProfile':r['profile'] is not None,'hasReports':any(any(v is not None for v in row['values']) for b in r['reports'].values() for row in b['rows'])})
    write(out/(c+'.json'),r)
counts['companies']=len(companies);counts['marketCompanies']=sum(r['market'] is not None for r in companies.values());counts['companiesWithReports']=sum(r['hasReports'] for r in summary)
manifest={'schema':1,'sources':sources,'counts':dict(counts),'sourceVerification':verification,'companies':summary,'fundamentalSourceNotes':source_notes,'notes':['Frozen values supplied by user; no live feed or FX conversion.','The ZIP profile supersedes the older Yahoo Profile worksheet, which contains rate-limited rows.','Ticker TRUE is normalized from an Excel Boolean cell, identified by PT Triniti Dinamik Tbk.','Workbook ROE, dividend yield and percentage change are fractional ratios despite percent-labelled headers.','CSV values are original numeric strings; null source positions are explicit and never zero-filled.','TTM web values remain rounded source display strings; they are not annual or quarterly statements.']}
write(out/'index.json',manifest)
print(json.dumps({'counts':dict(counts),'files':len(companies)+1,'bytes':sum(p.stat().st_size for p in out.glob('*.json'))}))
