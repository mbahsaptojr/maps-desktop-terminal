'use strict';
// Extract the inputs needed by Comparison from the existing fundamentals snapshot.
const fs = require('node:fs');
const path = require('node:path');
const data = path.join(__dirname, '../dist/data');
const root = path.join(data, 'fundamentals');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const num = value => value == null || value === '' || typeof value === 'boolean' || !Number.isFinite(Number(value))
 ? null : Number(value);
const divide = (a, b) => a != null && b > 0 ? a / b : null;
const positive = (...values) => values.find(value => value > 0) ?? null;
const sum = values => values.every(value => value != null) ? values.reduce((a, b) => a + b, 0) : null;
const average = (a, b) => a > 0 && b > 0 ? (a + b) / 2 : null;
const difference = (a, b) => a != null && b != null ? a - b : null;
const month = iso => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7));
const contiguous = (periods, length) => periods[0] && periods.slice(0, length).length === length &&
 periods.slice(0, length).every((p, i) => month(periods[0]) - month(p) === i * 3);
const scripless = read(path.join(data, 'stock-profile-scripless.json')).stocks;

function input(record) {
 const quarter = record.reports['income-quarterly'];
 const balance = record.reports['balance-quarterly'];
 const annual = record.reports['balance-annual'];
 const dates = quarter?.periods || [];
 const latest = dates[0];
 const balanceDate = balance?.periods[0];
 const yearAgo = balanceDate && balance.periods.find(p => month(balanceDate) - month(p) === 12);
 const point = (block, period, ...keys) => {
  if (!period || !block) return null;
  const i = block.periods.indexOf(period);
  if (i < 0) return null;
  for (const key of keys) {
   const value = num(block.rows.find(row => row.key === key)?.values[i]);
   if (value != null) return value;
  }
  return null;
 };
 const q = (...keys) => point(quarter, latest, ...keys);
 const b = (...keys) => point(balance, balanceDate, ...keys);
 const sameCurrency = quarter?.currency && quarter.currency === balance?.currency;
 const balancesAligned = sameCurrency && latest === balanceDate;
 const mean = (...keys) => balancesAligned ? average(b(...keys), point(balance, yearAgo, ...keys)) : null;
 const ttm = (...keys) => contiguous(dates, 4) ? sum(dates.slice(0, 4).map(period => point(quarter, period, ...keys))) : null;
 const f = record.fundamental?.values || {};
 const reportNet = ttm('NetIncomeCommonStockholders', 'NetIncome');
 const reportRevenue = ttm('TotalRevenue', 'OperatingRevenue');
 const revenue = q('TotalRevenue', 'OperatingRevenue');
 const ebit = ttm('EBIT', 'OperatingIncome');
 const depreciation = ttm('ReconciledDepreciation', 'DepreciationAndAmortizationInIncomeStatement');
 const ebitda = ttm('EBITDA') ?? (ebit != null && depreciation != null ? ebit + depreciation : null);
 const pretax = ttm('PretaxIncome');
 const tax = ttm('TaxProvision');
 const equity = b('CommonStockEquity', 'StockholdersEquity');
 const shares = positive(scripless[record.code]?.at(-1)?.listedShares, b('OrdinarySharesNumber', 'ShareIssued'),
  point(annual, annual?.periods[0], 'OrdinarySharesNumber', 'ShareIssued'),
  divide(num(f['Kapitalisasi Pasar (IDR)']), num(f['Harga (IDR)'])));
 const quarterEps = q('BasicEPS') ?? divide(q('NetIncomeCommonStockholders', 'NetIncome'), q('BasicAverageShares') || shares);
 const cost = q('CostOfRevenue');
 const previousBalance = balanceDate && balance.periods.find(p => month(balanceDate) - month(p) === 3);
 const working = key => balancesAligned ? average(b(key), point(balance, previousBalance, key)) : null;
 const turnover = divide(revenue, working('AccountsReceivable'));
 const dso = divide(90, turnover);
 const dio = divide(working('Inventory'), cost / 90);
 const dpo = divide(working('AccountsPayable'), cost / 90);
 const currentLiabilities = b('CurrentLiabilities');
 const debt = b('TotalDebt');
 const cash = b('CashAndCashEquivalents', 'CashCashEquivalentsAndShortTermInvestments');
 const industry = record.profile?.industry || f.Industri || '';
 const sector = record.profile?.sector || record.market?.values?.Sektor || '';
 const bookMultiple = num(f['PBV (x)']);
 const taxRate = divide(tax, pretax);
 return {
  industry, sector, financial: /bank|insurance|financial services|perbankan|asuransi/i.test(industry + ' ' + sector),
  price: positive(num(f['Harga (IDR)']), num(record.market?.values?.['Harga (Rp)'])),
  shares, eps: num(f['EPS TTM (IDR)']) ?? (quarter?.currency === 'IDR' ? ttm('BasicEPS') : null),
  annualEps: quarter?.currency === 'IDR' && quarterEps != null ? quarterEps * 4 : null,
  sales: num(f['Pendapatan TTM (IDR)']) ?? (quarter?.currency === 'IDR' ? reportRevenue : null),
  book: positive(divide(num(f['Kapitalisasi Pasar (IDR)']), bookMultiple), balance?.currency === 'IDR' ? equity : null),
  ebit: quarter?.currency === 'IDR' ? ebit : null, ebitda: quarter?.currency === 'IDR' ? ebitda : null,
  netDebt: balance?.currency === 'IDR' ? difference(debt, cash) : null,
  gross: divide(q('GrossProfit') ?? difference(revenue, cost), revenue),
  operating: divide(q('OperatingIncome'), revenue),
  net: divide(q('NetIncomeCommonStockholders', 'NetIncome'), revenue),
  roa: divide(reportNet, mean('TotalAssets')),
  roe: divide(reportNet, mean('CommonStockEquity', 'StockholdersEquity')) ?? num(f['ROE (%)']),
  roce: balancesAligned ? divide(ebit, difference(b('TotalAssets'), currentLiabilities)) : null,
  roic: ebit != null && taxRate != null && taxRate >= 0 && taxRate <= 1 ? divide(ebit * (1 - taxRate), mean('InvestedCapital')) : null,
  dso, dio, dpo, cycle: [dso, dio, dpo].every(value => value != null) ? dso + dio - dpo : null,
  assetTurnover: divide(reportRevenue, mean('TotalAssets')), receivablesTurnover: turnover,
  currentRatio: divide(b('CurrentAssets'), currentLiabilities)
 };
}

const manifest = read(path.join(root, 'index.json'));
const records = Object.fromEntries(manifest.companies.map(({code}) =>
 [code, input(read(path.join(root, code + '.json')))]));
fs.writeFileSync(path.join(data, 'stock-comparison.json'), JSON.stringify({ schema: 1, records }) + '\n');
console.log('Built Comparison data for ' + Object.keys(records).length + ' issuers.');
