'use strict';
(() => {
 const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
 const ranges = [1, 2, 3, 4, 5];
 const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
 const label = years => years + ' tahun terakhir';
 const unavailable = '<p class="sd-season-status">Data seasonality belum tersedia</p>';
 const view = () => ({ years: 5, snapshot: null, listing: null, rows: null });

 const returnBetween = (current, previous) =>
  current > 0 && previous > 0 ? (current / previous - 1) * 100 : null;

 function annualRows(days, prices, year, listingDate) {
  const closes = new Map();
  days.forEach((date, i) => {
   if ((!listingDate || date >= listingDate) && Number.isFinite(prices[i]) && prices[i] > 0) {
    closes.set(date.slice(0, 7), prices[i]);
   }
  });
  const latestByYear = new Map();
  for (const [month, price] of closes) latestByYear.set(month.slice(0, 4), price);
  const rows = [];
  for (let y = year; y > year - 5; y--) {
   if (!latestByYear.has(String(y))) continue;
   const values = months.map((_, i) => {
    const m = String(i + 1).padStart(2, '0');
    const previous = i ? y + '-' + String(i).padStart(2, '0') : (y - 1) + '-12';
    return returnBetween(closes.get(y + '-' + m), closes.get(previous));
   });
   values.push(returnBetween(latestByYear.get(String(y)), closes.get((y - 1) + '-12')));
   rows.push({ year: y, values });
  }
  return rows;
 }

 function summarize(rows) {
  return Array.from({ length: 13 }, (_, i) => {
   const values = rows.map(row => row.values[i]).filter(Number.isFinite);
   if (!values.length) return { average: null, probability: null };
   return {
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    probability: values.filter(value => value > 0).length / values.length * 100
   };
  });
 }

 function cell(value, max, probability = false) {
  if (!Number.isFinite(value)) return '<td class="sd-heat-cell missing">–</td>';
  const text = probability ? Math.round(value) + '%' : decimal.format(Math.abs(value) < .005 ? 0 : value);
  const neutral = !probability && value === 0;
  const positive = probability ? value >= 50 : value > 0;
  const intensity = probability ? Math.abs(value - 50) / 50 : Math.abs(value) / max;
  const tone = neutral ? 'neutral' : positive ? 'positive' : 'negative';
  return '<td class="sd-heat-cell ' + tone + '" style="--heat:' +
   (20 + Math.min(1, intensity) * 60).toFixed(2) + '%">' + text + '</td>';
 }

 function heatmap(rows, key, code) {
  const summary = summarize(rows);
  const max = Math.max(30, ...rows.flatMap(row => row.values.map(value => Math.abs(value ?? 0))),
   ...summary.map(col => Math.abs(col.average ?? 0)));
  const row = (name, html) => '<tr><th scope="row">' + name + '</th>' + html.join('') + '</tr>';
  return '<div class="sd-season-scroll" role="region" tabindex="0" aria-label="Tabel Seasonality" data-keep-scroll="' +
   esc(key + '-seasonality-' + code) + '"><table class="sd-season-table" aria-label="Seasonality ' + esc(code) +
   '"><thead><tr><th scope="col" aria-label="Tahun pengamatan"></th>' +
   [...months, 'Tahun'].map(name => '<th scope="col">' + name + '</th>').join('') +
   '</tr></thead><tbody>' + rows.map(record => row(record.year, record.values.map(value => cell(value, max)))).join('') +
   '</tbody><tfoot>' + row('Rata-rata', summary.map(col => cell(col.average, max))) +
   row('Probabilitas', summary.map(col => cell(col.probability, max, true))) + '</tfoot></table></div>';
 }

 function snapshot(stock) {
  const now = new Date();
  const year = Number(MAPSHub.isoDay(now).slice(0, 4));
  const days = MAPSHub.tradingDays(1550, now).map(MAPSHub.isoDay);
  const prices = MAPSHub.closes(stock.code, days.length).slice();
  prices[prices.length - 1] = stock.price;
  return { year, days, prices };
 }

 function dropdown(years, key) {
  const radioName = esc(key + '-seasonality-range');
  return '<details class="sd-season-filter"><summary aria-label="Rentang Seasonality, ' + label(years) +
   '"><span>' + label(years) + '</span>' + icon('chevron-down') + '</summary>' +
   '<div class="sd-season-options" role="group" aria-label="Rentang tahun">' +
   ranges.map(n => '<label><input type="radio" name="' + radioName + '" value="' + n +
    '" data-season-range' + (n === years ? ' checked' : '') + '>' + label(n) + '</label>').join('') + '</div></details>';
 }

 function panel(stock, settings, key) {
  const code = stock.code;
  const base = '<div class="sd-season-view" data-season-code="' + esc(code) + '">';
  if (!/^[A-Z][A-Z0-9]{3}$/.test(code) || MAPSInstruments.get(code)) return base + unavailable + '</div>';
  const repo = MAPSFundamentals;
  if (!settings.snapshot) settings.snapshot = snapshot(stock);
  repo.ensure(code);
  const status = repo.status(code);
  const header = '<div class="sd-season-head">' + dropdown(settings.years, key) + '<span class="sp-simulation">Simulasi</span></div>';
  if (status === 'loading') {
   const placeholders = '<i></i>'.repeat(13);
   return base + header + '<div class="sd-season-skeleton" role="status" aria-label="Memuat Seasonality">' +
    placeholders.repeat(settings.years) + '</div></div>';
  }
  if (status === 'error') return base + header +
   '<div class="sd-season-status" role="alert">Gagal memuat data <button type="button" class="btn small" data-fund-retry="' +
   esc(code) + '">Coba lagi</button></div></div>';
  const rawListing = repo.get(code)?.profile?.listingDate;
  const listing = typeof rawListing === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawListing) ? rawListing.slice(0, 10) : null;
  if (!settings.rows || settings.listing !== listing) {
   const { days, prices, year } = settings.snapshot;
   settings.rows = annualRows(days, prices, year, listing);
   settings.listing = listing;
  }
  const rows = settings.rows.slice(0, settings.years);
  return base + header + (rows.some(row => row.values.some(Number.isFinite)) ?
   heatmap(rows, key, code) + '<p class="sd-season-note">Seasonality membantu melihat pola kenaikan dan penurunan harga menurut bulan dari riwayat yang ditampilkan.</p>' :
   unavailable) + '</div>';
 }

 document.addEventListener('pointerdown', event => {
  document.querySelectorAll('.sd-season-filter[open]').forEach(filter => {
   if (!filter.contains(event.target)) filter.open = false;
  });
 });
 document.addEventListener('keydown', event => {
  const filter = event.target.closest('.sd-season-filter[open]');
  if (!filter || event.key !== 'Escape') return;
  event.preventDefault();
  filter.open = false;
  filter.querySelector('summary').focus();
 });

 window.MAPSStockSeasonality = { view, panel };
})();
