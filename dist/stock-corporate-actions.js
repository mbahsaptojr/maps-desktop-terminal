'use strict';
(() => {
 const order = ['Semua', 'Dividend', 'Stock Split', 'Reverse Split', 'Right Issue', 'Warrant', 'Bonus', 'Tender Offer', 'RUPS'];
 const dates = ['Cum Date', 'Ex Date', 'Record Date', 'Payment Date'];
 const layouts = {
  Dividend: { columns: ['Dividend', ...dates], width: [17, 17, 17, 22, 27] },
  'Stock Split': { columns: ['Ratio', ...dates.slice(0, 3)], width: [16, 25, 25, 34],
   description: 'Stock split adalah pemecahan nilai saham sehingga jumlah lembar saham bertambah dan harga per saham turun.' },
  'Reverse Split': { columns: ['Ratio', ...dates.slice(0, 3)],
   description: 'Reverse split menggabungkan beberapa saham lama menjadi lebih sedikit saham baru.' },
  'Right Issue': { columns: ['Ratio', ...dates.slice(0, 3), 'Trading Period'], width: [11, 15, 15, 19, 40],
   description: 'Right issue adalah hak bagi pemegang saham lama untuk membeli saham baru terlebih dahulu dengan harga khusus.' },
  Warrant: { columns: ['Exercise Price', 'Trading Start', 'Trading End', 'Exercise Start', 'Exercise End'], width: [25, 19, 17, 20, 19],
   description: 'Warrant adalah efek yang memberi hak untuk membeli saham pada harga tertentu dalam periode waktu tertentu.' },
  Bonus: { columns: ['Ratio', ...dates], width: [17, 17, 17, 22, 27],
   description: 'Saham bonus adalah saham gratis yang dibagikan perusahaan kepada pemegang saham dari kapitalisasi laba ditahan.' },
  'Tender Offer': { columns: ['Date'],
   description: 'Tender offer adalah penawaran untuk membeli saham dari pemegang saham dengan syarat tertentu.' },
  RUPS: { columns: ['Date', 'Time', 'Venue'], width: [14, 10, 76],
   description: 'RUPS adalah forum resmi tertinggi dalam perusahaan tempat pemegang saham mengambil keputusan penting.' }
 };
 const hints = {
  'Cum Date': 'Hari perdagangan terakhir dengan hak atas aksi korporasi.',
  'Ex Date': 'Hari pertama saham diperdagangkan tanpa hak atas aksi korporasi.',
  'Record Date': 'Tanggal pencatatan pemegang saham yang berhak.',
  'Payment Date': 'Tanggal pembayaran dividen atau distribusi saham bonus.'
 };
 const categoryNames = new Map(Object.keys(layouts).map(type => [type.toLowerCase(), type]));
 categoryNames.set('dividen', 'Dividend');
 categoryNames.set('rights issue', 'Right Issue');
 const aliases = {
  Dividend: ['Dividend per share', 'Dividen per Saham', 'Dividend'],
  Date: ['Event Date', 'Tanggal RUPS', 'Date', 'Tanggal'],
  'Record Date': ['Recording Date', 'Record Date'],
  'Trading Period': ['Trading Period', 'Periode Perdagangan'],
  'Trading Start': ['Trading Start', 'Trading Start Date'],
  'Trading End': ['Trading End', 'Trading End Date'],
  'Exercise Start': ['Exercise Start', 'Exercise Start Date'],
  'Exercise End': ['Exercise End', 'Exercise End Date'],
  Venue: ['Venue', 'Tempat'],
  Time: ['Time', 'Waktu'],
  Ratio: ['Ratio', 'Rasio']
 };
 const month = Object.fromEntries([
  ['jan','januari','january'], ['feb','februari','february'], ['mar','maret','march'], ['apr','april'],
  ['mei','may'], ['jun','juni','june'], ['jul','juli','july'], ['agt','ags','agu','aug','agustus','august'],
  ['sep','sept','september'], ['okt','oct','oktober','october'], ['nov','november'], ['des','dec','desember','december']
 ].flatMap((names, index) => names.map(name => [name, String(index + 1).padStart(2, '0')])));
 const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
 const demoBadge = '<span class="sp-simulation">Simulasi</span>';
 const isSampleIssuer = code => code === 'BRPT';
 let samples, state;

 function ensureSample() {
  if (state) return;
  state = 'loading';
  fetch('data/stock-corporate-actions.json')
   .then(response => {
    if (!response.ok) throw new Error('Corporate action examples unavailable');
    return response.json();
   }).then(data => {
    if (data.schema !== 1 || !data.stocks?.BRPT) throw new Error('Invalid corporate action examples');
    samples = data.stocks;
    state = 'ready';
   }).catch(() => { state = 'error'; }).finally(() => {
    if (document.querySelector('[data-ca-code="BRPT"]')) MAPSHub.rerender();
   });
 }

 function sortDate(value) {
  const raw = String(value ?? '');
  const iso = raw.match(/^\d{4}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  const parsed = raw.toLowerCase().match(/\b(\d{1,2})\s+([a-z]+)\.?\s+(\d{4}|\d{2})\b/);
  if (!parsed || !month[parsed[2]]) return '';
  const year = parsed[3].length === 4 ? parsed[3] : '20' + parsed[3];
  return year + '-' + month[parsed[2]] + '-' + parsed[1].padStart(2, '0');
 }

 function fromRecord(event, sample = false) {
  const values = event.values;
  const type = categoryNames.get(String(values['Jenis Aksi'] || values.Type || '').trim().toLowerCase());
  if (!type) return null;
  const read = col => (aliases[col] || [col]).map(key => values[key]).find(value => value != null && value !== '');
  const rows = layouts[type].columns.map(col => {
   const value = read(col);
   return col === 'Dividend' && Number.isFinite(value) ? 'Rp' + rupiah.format(value) : value;
  });
  const dateColumn = type === 'Warrant' ? 'Trading Start' : type === 'RUPS' || type === 'Tender Offer' ? 'Date' : 'Cum Date';
  return { type, date: sortDate(read(dateColumn) ?? read('Date')), rows, sample };
 }

 function groupEvents(events) {
  const grouped = new Map();
  for (const event of events) {
   if (!grouped.has(event.type)) grouped.set(event.type, []);
   grouped.get(event.type).push(event);
  }
  for (const rows of grouped.values()) rows.sort((a, b) => b.date.localeCompare(a.date));
  return grouped;
 }

 function table(type, events) {
  const { columns, width } = layouts[type];
  const cols = width ? '<colgroup>' + width.map(percent => '<col style="width:' + percent + '%">').join('') + '</colgroup>' : '';
  const headings = columns.map(label => '<th scope="col">' +
   (hints[label] ? '<abbr title="' + esc(hints[label]) + '">' + label + '</abbr>' : label) + '</th>').join('');
  const body = events.length ? events.map(event => '<tr>' +
   event.rows.map((v, i) => '<td' + (columns[i] === 'Venue' && v ? ' title="' + esc(v) + '"' : '') +
    '>' + esc(v ?? '–') + '</td>').join('') + '</tr>').join('') :
   '<tr><td class="ca-empty" colspan="' + columns.length + '">Tidak ada data</td></tr>';
  return '<div class="ca-table-scroll" tabindex="0" role="region" aria-label="' + esc(type) + '"><table class="ca-table">' +
   cols + '<thead><tr>' + headings + '</tr></thead><tbody>' + body + '</tbody></table></div>';
 }

 function matches(section) {
  return order.map(type => '<button type="button" class="chip" data-sd-corporate-type="' + type + '" aria-pressed="' +
   (type === section) + '">' + type + '</button>').join('');
 }

 function panel(code, section, key) {
  const repo = MAPSFundamentals;
  repo.ensure(code);
  const reported = (repo.get(code)?.events || []).map(event => fromRecord(event)).filter(Boolean);
  const loadExamples = !reported.length && isSampleIssuer(code);
  if (loadExamples) ensureSample();
  const codeState = loadExamples ? state : repo.status(code);
  const recordedDemo = window.MAPSMarkets?.corporateEvent(code);
  let events = reported;
  if (!events.length && samples?.[code]) {
   events = Object.entries(samples[code]).flatMap(([type, items]) => items.map(([date, ...rows]) => ({ type, date, rows, sample: true })));
  } else if (!events.length && recordedDemo) {
   events = [fromRecord(recordedDemo, true)].filter(Boolean);
  }
  const grouped = groupEvents(events);
  const selected = grouped.get(section) || [];
  const overview = section === 'Semua';
  const sample = overview ? events.some(event => event.sample) : selected.some(event => event.sample);
  let content;
  if (codeState === 'loading') {
   content = '<p role="status" class="ca-status">Memuat…</p>';
  } else if (codeState === 'error') {
   const retry = isSampleIssuer(code) ? 'data-ca-retry' : 'data-fund-retry="' + esc(code) + '"';
   content = '<div role="alert" class="ca-status">Gagal memuat aksi korporasi <button type="button" class="btn small" ' +
    retry + '>Coba lagi</button></div>';
  } else if (overview) {
   const recent = [...grouped.values()].map(rows => rows[0]).sort((a, b) => b.date.localeCompare(a.date));
   content = recent.length ? recent.map(event => '<section class="ca-card"><header><h3><abbr title="' +
    esc(layouts[event.type].description || 'Pembagian dividen tunai per saham.') + '">' + event.type +
    '</abbr></h3></header>' + table(event.type, [event]) + '</section>').join('') :
    '<p class="ca-status">Tidak ada data</p>';
  } else {
   const description = layouts[section].description;
   content = (description ? '<p class="ca-description">' + esc(description) + '</p>' : '') + table(section, selected);
  }
  const mode = overview ? ' overview' : section === 'RUPS' ? ' meeting' : ' history';
  return '<div class="sd-ca" data-ca-code="' + esc(code) + '"><header class="ca-controls"><div class="ca-chips" role="group" aria-label="Corporate action type" data-keep-scroll="' +
   esc(key + '-ca-chips') + '">' + matches(section) + '</div>' + (sample && codeState !== 'loading' && codeState !== 'error' ? demoBadge : '') +
   '</header><div class="ca-results' + mode + '" data-keep-scroll="' + esc(key + '-ca-' + code + '-' + section) + '">' +
   content + '</div></div>';
 }

 document.addEventListener('click', event => {
  if (!event.target.closest('[data-ca-retry]')) return;
  state = null;
  ensureSample();
  MAPSHub.rerender();
 });

 window.MAPSStockCorporateActions = { panel };
})();
