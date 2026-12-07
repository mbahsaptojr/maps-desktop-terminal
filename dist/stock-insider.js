'use strict';
(() => {
 const headers = ['Tanggal', 'Nama', 'Aksi', 'Shares Traded', 'Current', 'Previous', 'Harga (Rp)'];
 const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
 const integer = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
 const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
 const people = ['ARI NUGRAHA', 'DINA PRAMUDITA', 'RAKA WIRATAMA', 'MAYA KUSUMA',
  'FADLI SETIAWAN', 'LARAS UTAMI', 'RINA MAHARDIKA', 'PT INVESTAMA CONTOH UTAMA'];
 const schedule = [
  ['2025-09-09', 4, 110000],
  ['2025-09-22', 5, -95000],
  ['2025-10-03', 0, 220000],
  ['2025-10-03', 3, 140000],
  ['2025-11-10', 7, -605000],
  ['2025-12-11', 1, 195000],
  ['2026-01-12', 2, 250000],
  ['2026-01-28', 1, 310000],
  ['2026-02-10', 6, -100000],
  ['2026-03-16', 1, 300000],
  ['2026-03-16', 4, -85000],
  ['2026-03-25', 0, 802056],
  ['2026-03-25', 1, 170000],
  ['2026-03-25', 2, -120000],
  ['2026-03-25', 3, 240569],
  ['2026-03-25', 5, 185000],
  ['2026-03-25', 7, 430000]
 ];
 const models = new Map();

 function exampleFor(stock) {
  if (models.has(stock.code)) return models.get(stock.code);

  // The entire ledger, including the denominator, is an illustration.
  const seed = [...stock.code].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 0);
  const sharesOutstanding = stock.code === 'BBCA' ? 123275050000 : 1e9 + seed % 17000 * 1e6;
  const balance = people.map((_, i) => Math.round(sharesOutstanding * (i === 7 ? .056 : .00007 + .000035 * i)));
  const benchmark = Math.max(1, stock.prev || stock.price || 1);
  const individualCount = people.length - 1;
  const rows = schedule.map(([date, person, change], i) => {
   const name = people[person === individualCount ? person : (person + seed) % individualCount];
   const previous = balance[person];
   const quantity = Math.abs(change) + seed % 18131 + i * 700;
   const action = change < 0 ? 'Sell' : 'Buy';
   const current = previous + (action === 'Buy' ? quantity : -quantity);
   balance[person] = current;
   const price = stock.code === 'BBCA' && date === '2026-03-25' ? 6982 :
    Math.max(1, Math.round(benchmark * (1.03 + Number(date.slice(5, 7)) * .015 + seed % 13 * .002)));
   return { date, name, action, quantity, previous, current, price };
  }).reverse();
  const model = { sharesOutstanding, rows };
  models.set(stock.code, model);
  return model;
 }

 function formatDate(iso) {
  const [year, month, day] = iso.split('-');
  return day + ' ' + months[Number(month) - 1] + ' ' + year;
 }

 function panel(stock, key) {
  if (MAPSInstruments.get(stock.code)) {
   return '<div class="sd-insider-empty">Tidak ada data insider</div>';
  }
  const { sharesOutstanding, rows } = exampleFor(stock);
  const amount = (value, sign = '') =>
   '<strong>' + integer.format(value) + '</strong><small>' +
   sign + decimal.format(value * 100 / sharesOutstanding) + '%</small>';
  const body = rows.map(row => {
   const buy = row.action === 'Buy';
   const tone = buy ? 'sd-insider-buy' : 'sd-insider-sell';
   const sign = buy ? '+' : '−';
   return '<tr class="' + tone + '"><td><time datetime="' + row.date + '">' + formatDate(row.date) +
    '</time></td><td class="sd-insider-name">' + esc(row.name) + '</td><td class="sd-insider-action">' + row.action +
    '</td><td class="sd-insider-position">' + amount(row.quantity, sign) +
    '</td><td class="sd-insider-position">' + amount(row.current, sign) +
    '</td><td class="sd-insider-previous">' + amount(row.previous) + '</td><td>' + integer.format(row.price) + '</td></tr>';
  }).join('');
  const caption = 'Transaksi insider ' + stock.code + ' · Simulasi';
  return '<div class="sd-insider" data-sd-insider="' + esc(stock.code) + '">' +
   '<div class="sd-insider-label"><span class="sp-simulation">Simulasi</span></div>' +
   '<div class="sd-insider-scroll" tabindex="0" role="region" aria-label="' + esc(caption) +
   '" data-keep-scroll="' + esc(key + '-insider-' + stock.code) + '">' +
   '<table class="sd-insider-table" aria-label="' + esc(caption) + '"><thead><tr>' +
   headers.map(label => '<th scope="col">' + label + '</th>').join('') +
   '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
 }

 window.MAPSStockInsider = { panel };
})();
