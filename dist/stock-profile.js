'use strict';
(() => {
 const series = { Asing: '#ef5350', Domestik: '#e6a11d' };
 const periods = { '6M': 6, '1Y': 12, '2Y': 24, '3Y': 36, '5Y': 60 };
 const sections = ['Kepemilikan Direksi & Komisaris', 'Ultimate Beneficiary Owner', 'Jumlah Pemegang Saham', 'Komposisi Pemegang Saham', 'Pemegang Saham', 'Tentang Perusahaan', 'Bidang Usaha', 'Kategori', 'Pimpinan Perusahaan', 'Komisioner'];
 const empty = '<p class="sp-empty">Data tidak tersedia</p>';
 const integer = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
 const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
 const monthFormat = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' });
 const view = () => ({ series: 'Semua', unit: '%', period: '1Y', holders: '>1%', expanded: new Map() });
 const simulation = '<span class="sp-simulation" aria-label="Data simulasi">Simulasi</span>';
 const simulated = html => '<span class="sp-simulated-value">' + html + ' ' + simulation + '</span>';
 const date = iso => iso ? dateFormat.format(new Date(iso)) : '—';
 const value = text => esc(text ?? '—') || '—';
 const fieldList = fields => '<dl class="sp-fields">' + fields.map(([label, html]) =>
  '<div><dt>' + esc(label) + '</dt><dd>' + html + '</dd></div>').join('') + '</dl>';
 const section = (title, body, right = '') => '<section class="sp-section"><header><h3>' + esc(title) + '</h3>' + right + '</header>' + body + '</section>';
 const siteLink = (url, label) => {
  try {
   const parsed = new URL(url);
   if (['http:', 'https:'].includes(parsed.protocol)) {
    return '<a href="' + esc(parsed.href) + '" target="_blank" rel="noopener noreferrer">' + esc(label || parsed.hostname) + '</a>';
   }
  } catch {}
  return '—';
 };
 const compact = shares => {
  if (typeof shares === 'string') return value(shares);
  if (!Number.isFinite(shares)) return '—';
  for (const [factor, suffix] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
   if (Math.abs(shares) >= factor) return (shares / factor).toFixed(2) + suffix;
  }
  return integer.format(shares);
 };
 const badge = text => '<span class="sp-badge">' + esc(text) + '</span>';
 const controls = (key, label, options, selected) => '<div class="sp-controls sp-controls-' + key +
  '" role="group" aria-label="' + esc(label) + '">' + options.map(([id, text]) =>
   '<button type="button" class="chip" data-sp-control="' + key + '" data-sp-value="' + esc(id) +
   '" aria-pressed="' + (selected === id) + '">' + esc(text) + '</button>').join('') + '</div>';

 let ownership, scripless, pending, loadFailed;
 async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Ownership snapshot unavailable');
  return response.json();
 }
 function ensureOwnership(onChange) {
  if (ownership || pending || loadFailed) return;
  pending = Promise.all([
   loadJSON('data/stock-profile-ownership.json'),
   loadJSON('data/stock-profile-scripless.json')
  ]).then(([holders, database]) => {
   if (database.schema !== 1 || !database.stocks) throw new Error('Invalid scripless snapshot');
   ownership = holders;
   scripless = database;
  }).catch(() => { loadFailed = true; })
   .finally(() => { pending = null; onChange(); });
 }
 const retry = onChange => { loadFailed = false; ensureOwnership(onChange); };
 const skeleton = '<div class="sp-skeleton" aria-hidden="true"><i></i><i></i></div>';
 const error = attr => '<p class="sp-empty" role="alert">Gagal memuat data <button type="button" class="btn small" ' + attr + '>Coba lagi</button></p>';

 function sampleData(code) {
  const seed = [...code].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 0);
  const sharesOutstanding = 90e9 + (seed % 50) * 1e9;
  const baseCount = 370000 + seed % 370000;
  const monthEnd = offset => new Date(Date.UTC(2026, 11 - offset, 0)).toISOString().slice(0, 10);
  const holding = (name, percent, location, type, country, scrip = false) => {
   const shares = Math.round(sharesOutstanding * percent / 100);
   return { name, percent, shares, location, type, nationality: country, domicile: country,
    scripless: scrip ? 0 : shares, scrip: scrip ? shares : 0, date: monthEnd(0) };
  };
  return {
   sharesOutstanding,
   insiders: [
    { name: 'Komisaris Utama (contoh)', role: 'K', shares: 32e6 + seed % 1e6 },
    { name: 'Direktur Utama (contoh)', role: 'D', shares: 8e6 + seed % 1e6 },
    { name: 'Direktur Keuangan (contoh)', role: 'D', shares: 720000 + seed % 500000 }
   ],
   ubo: ['Pemilik Akhir Contoh'],
   holderCounts: Array.from({ length: 6 }, (_, i) => ({
    date: monthEnd(i), count: baseCount - [0, 28400, 40500, 37100, 52200, 62800][i]
   })),
   composition: Array.from({ length: 60 }, (_, i) => {
    const total = sharesOutstanding * .46;
    const domestic = Math.round(total * (.19 + i * .0024 + Math.sin((i + seed % 9) / 3) * .019));
    return { date: monthEnd(59 - i), domestic, foreign: Math.round(total) - domestic };
   }),
   holders: [
    holding('Pemegang Saham Pengendali Contoh', 54, 'Local', 'CP (Perusahaan)', 'Indonesia', true),
    holding('Dana Investasi Nusantara Contoh', 4.8, 'Local', 'MF (Reksa Dana)', 'Indonesia'),
    holding('Dana Investasi Global Contoh', 2.6, 'Foreign', 'MF (Reksa Dana)', 'Singapura'),
    holding('Investor Perorangan Contoh', .7, 'Local', 'ID (Individu)', 'Indonesia'),
    { ...holding('Masyarakat (gabungan, contoh)', 37.9, 'Campuran', 'Publik', 'Beragam'), aggregate: true }
   ],
   listingDate: '2000-05-31',
   ipoPrice: 1000 + (seed % 24) * 50
  };
 }

 function insiderTable(data) {
  const insiders = (data.insiders || []).filter(person => person.shares > 0).sort((a, b) => b.shares - a.shares);
  const legend = '<div class="sp-roles">' + [['K', 'Komisaris'], ['D', 'Direksi'], ['P', 'Pengendali']]
   .map(([role, label]) => '<span>' + badge(role) + ' ' + label + '</span>').join('') + '</div>';
  if (!insiders.length) return empty + legend;
  const rows = insiders.map(person => {
   const percent = data.sharesOutstanding > 0 ? person.shares / data.sharesOutstanding * 100 : null;
   const formatted = percent === null ? '—' : percent < .001 ? '&lt; 0.001%' : Number(percent.toPrecision(1)) + '%';
   return '<tr><td>' + value(person.name) + ' ' + (['K', 'D', 'P'].includes(person.role) ? badge(person.role) : '') +
    '</td><td>' + compact(person.shares) + '</td><td>' + formatted + '</td></tr>';
  });
  return '<table class="sp-insiders"><thead><tr><th>Nama</th><th>Saham</th><th>%</th></tr></thead><tbody>' +
   rows.join('') + '</tbody></table>' + legend;
 }

 function holderCounts(data) {
  const rows = [...(data.holderCounts || [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return rows.length ? '<ul class="sp-counts">' + rows.map((row, i) => {
   const previous = rows[i + 1];
   const change = previous ? row.count - previous.count : 0;
   const tone = change > 0 ? 'gain' : change < 0 ? 'loss' : 'flat';
   const delta = change === 0 && !previous ? '0.000' : (change > 0 ? '+' : '') + integer.format(change);
   return '<li><time datetime="' + esc(row.date) + '">' + date(row.date) + '</time><span>' +
    integer.format(row.count) + ' <span class="sp-' + tone + '">(' + delta + ')</span></span></li>';
  }).join('') + '</ul>' : empty;
 }

 function investorBreakdown(snapshot, settings) {
  const regions = [['Domestik', 'domestic'], ['Asing', 'foreign']]
   .filter(([label]) => settings.series === 'Semua' || label === settings.series);
  const percent = settings.unit === '%';
  const format = shares => percent ? (shares / snapshot.scriplessShares * 100).toFixed(2) + '%' : integer.format(shares);
  function breakdown(key, title, labels) {
   const data = snapshot[key];
   if (!data) return '';
   const rows = labels.map((name, i) => [name, regions.map(([, field]) => data[field][i])])
    .filter(([, shares]) => shares.some(n => n > 0))
    .sort((a, b) => b[1].reduce((sum, n) => sum + n, 0) - a[1].reduce((sum, n) => sum + n, 0));
   if (!rows.length) return '';
   const header = '<tr><th>' + title + '</th>' + regions.map(([label]) => '<th>' + label + '</th>').join('') + '</tr>';
   const body = rows.map(([name, shares]) => '<tr><td>' + esc(name) + '</td>' +
    shares.map(n => '<td>' + format(n) + '</td>').join('') + '</tr>').join('');
   return '<details class="sp-breakdown"' + (settings.expanded.get(key) ? ' open' : '') + '>' +
    '<summary data-sp-holder="' + key + '">' + title + '</summary><table class="sp-insiders"><thead>' + header +
    '</thead><tbody>' + body + '</tbody></table></details>';
  }
  const typeLabels = scripless.typeLabels.flatMap(label => scripless.typeThresholds.map(threshold =>
   label.split(':')[0] + ' · ' + threshold));
  return breakdown('types', 'Rincian tipe investor', typeLabels) +
   breakdown('classifications', 'Rincian klasifikasi investor', scripless.classificationLabels);
 }

 function composition(snapshots, settings, sample = false) {
  // Shares on the scripless register are the denominator for each region and its breakdown.
  const all = snapshots.filter(row =>
   Number.isFinite(row.domestic) && row.domestic >= 0 && Number.isFinite(row.foreign) && row.foreign >= 0 &&
   row.domestic + row.foreign > 0).sort((a, b) => a.date.localeCompare(b.date));
  const latest = all.at(-1)?.date;
  const cutoff = latest ? new Date(latest) : null;
  if (cutoff) {
   cutoff.setUTCDate(1);
   cutoff.setUTCMonth(cutoff.getUTCMonth() - periods[settings.period] + 1);
  }
  const rows = cutoff ? all.filter(row => new Date(row.date) >= cutoff) : [];
  const visible = Object.entries(series).filter(([name]) => settings.series === 'Semua' || settings.series === name);
  const percent = settings.unit === '%';
  const chartSeries = visible.map(([code, color]) => ({
   code, color, values: rows.map(row => {
    const shares = code === 'Asing' ? row.foreign : row.domestic;
    return percent ? shares / (row.foreign + row.domestic) * 100 : shares;
   })
  }));
  const range = rows.length ? '<span class="sp-note">' +
   (rows.length > 1 ? date(rows[0].date) + ' – ' : '') + date(latest) + '</span>' : '';
  const snapshot = rows.at(-1);
  const headline = rows.length === 1 ? '<div class="sp-composition-snapshot">' + chartSeries.map(s => {
   const amount = s.code === 'Asing' ? snapshot.foreign : snapshot.domestic;
   return '<div><span><i style="background:' + s.color + '"></i>' + s.code + '</span><strong>' +
    (percent ? s.values[0].toFixed(2) + '%' : integer.format(amount)) + '</strong><small>' +
    (percent ? integer.format(amount) + ' lembar' : 'lembar') + '</small></div>';
  }).join('') + '</div>' : '';
  const peak = Math.max(0, ...rows.flatMap(row => [row.domestic, row.foreign]));
  const step = Math.max(1, Math.ceil(peak / 4e9)) * 1e9;
  const ticks = [0, 1, 2, 3, 4].map(i => i * (percent ? 25 : step));
  const chart = rows.length > 1 ? MAPSHub.fitChart(chartSeries, {
   labels: rows.map(row => monthFormat.format(new Date(row.date))), tipLabels: rows.map(row => date(row.date)),
   domain: [0, ticks.at(-1)], ticks, showGrid: false, minH: 230, ariaLabel: sections[3],
   format: n => percent ? n + '%' : n / 1e9 + 'B',
   tipFormat: n => percent ? n.toFixed(2) + '%' : compact(n)
  }) : headline || empty;
  const legend = '<div class="sp-roles">' + visible.map(([name, color]) =>
   '<span><i style="background:' + color + '"></i>' + name + '</span>').join('') + '</div>';
  const plot = rows.length > 1 ? '<div class="sp-plot">' + chart + '</div>' + legend : chart;
  const periodControls = all.length > 1 ?
   controls('period', 'Periode komposisi', Object.keys(periods).map(id => [id, id]), settings.period) : '';
  const total = snapshot?.scriplessShares ? '<p class="sp-note">Total scripless ' + integer.format(snapshot.scriplessShares) + ' lembar</p>' : '';
  const breakdown = snapshot?.types || snapshot?.classifications ? investorBreakdown(snapshot, settings) : '';
  return section(sections[3], '<div class="sp-toolbar">' +
   controls('series', 'Komposisi investor', [['Semua', 'Semua'], ['Domestik', 'Domestik'], ['Asing', 'Asing']], settings.series) +
   controls('unit', 'Satuan komposisi', [['%', '%'], ['Vol', 'Vol']], settings.unit) + '</div>' +
   plot + periodControls + total + breakdown, (sample || range) ?
   '<div class="sp-section-meta">' + (sample ? simulation : '') + range + '</div>' : '');
 }

 function holders(data, sample, settings) {
  const available = data.holders || [];
  const filtered = (rows, source) => rows.map((holder, id) => ({ ...holder, id: source + '-' + id }))
   .filter(holder => settings.holders === 'all' || (holder.percent > 1 && !holder.aggregate))
   .sort((a, b) => b.percent - a.percent);
  const reported = filtered(available, 'yahoo');
  const examples = filtered(sample.holders, 'sample');
  function cards(list) {
   return list.map((holder, i) => '<details class="sp-holder"' +
    ((settings.expanded.get(holder.id) ?? i === 0) ? ' open' : '') + '><summary data-sp-holder="' + holder.id + '">' +
    badge(holder.percent.toFixed(2) + '%') + '<strong>' + value(holder.name) + '</strong><span>' +
    compact(holder.shares) + '</span>' + icon('chevron-down') + '</summary>' +
    fieldList([['Location', value(holder.location)], ['Type', value(holder.type)], ['Nationality', value(holder.nationality)],
     ['Scripless', compact(holder.scripless)], ['Domicile', value(holder.domicile)], ['Scrip', compact(holder.scrip)],
     ['Tanggal pelaporan', date(holder.date)]]) + '</details>').join('');
  }
  const exampleList = '<div class="sp-holder-group"><h4>Contoh struktur kepemilikan ' + simulation + '</h4>' + cards(examples) + '</div>';
  return section(sections[4], controls('holders', 'Filter pemegang saham', [['>1%', '(>1%)'], ['all', 'Semua']], settings.holders) +
   (reported.length ? '<div class="sp-holder-group">' + cards(reported) + '</div>' : '') + exampleList,
  '<button class="sp-map-link" type="button" data-sp-investor-map>Lihat Peta Investor</button>');
 }

 function company(profile, stock, sample) {
  const address = [profile.address1, profile.address2, profile.city, profile.state, profile.zip, profile.country].filter(Boolean).join(', ');
  const facts = fieldList([
   ['Nama Perusahaan', value(profile.longName || stock.name)],
   ['Alamat', address ? value(address) : simulated('Gedung Contoh, Jakarta, Indonesia')],
   ['Telepon', profile.phone ? value(profile.phone) : simulated('(021) 0000 0000')],
   ['Fax', profile.fax ? value(profile.fax) : simulated('(021) 0000 0001')],
   ['Email', profile.email ? value(profile.email) : simulated('investor@emiten.example')],
   ['Website', profile.website ? siteLink(profile.website) : simulated('emiten.example')],
   ['Tanggal Pencatatan', profile.listingDate ? date(profile.listingDate) : simulated(date(sample.listingDate))],
   ['Harga IPO', Number.isFinite(profile.ipoPrice) ? integer.format(profile.ipoPrice) : simulated(integer.format(sample.ipoPrice))]
  ]);
  const description = profile.longBusinessSummary ? esc(profile.longBusinessSummary) :
   simulated('Perusahaan contoh menyediakan produk dan layanan untuk pelanggan di Indonesia.');
  return facts + '<p>' + description + '</p>';
 }

 function officers(list) {
  return list.length ? '<ul class="sp-officers">' + list.map(({ Name, Title }) => {
   const initials = Name.trim().replace(/^(?:Mr|Ms|Mrs|Dr)\.\s+/i, '').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
   return '<li><span class="sp-avatar" aria-hidden="true">' + esc(initials) + '</span><div><strong>' +
    esc(Name) + '</strong><span>' + value(Title) + '</span></div></li>';
  }).join('') + '</ul>' : empty;
 }

 function panel(stock, settings, redraw) {
  const code = stock.code;
  const repo = MAPSFundamentals;
  if (stock.kind === 'equity' || !MAPSInstruments.get(code)?.underlying) repo.ensure(code);
  ensureOwnership(redraw);
  const record = repo.get(code);
  const profile = record?.profile || {};
  const data = ownership?.[code] || {};
  const sample = sampleData(code);
  const actualComposition = scripless?.stocks[code] || data.composition;
  const loading = !record && repo.status(code) === 'loading';
  const failed = repo.status(code) === 'error';
  const roster = (record?.officers || []).filter(person => person.Name);
  const commissioners = roster.filter(person => /commissioner|komisaris|komisioner/i.test(person.Title));
  const executives = roster.filter(person => !commissioners.includes(person));
  const business = [profile.sector, profile.industry].filter(Boolean).join(' · ');
  const categories = [...new Set([...(profile.categories || []), profile.sector, profile.industry].filter(Boolean))];
  const categoryChips = '<div class="sp-chips">' + categories.map(badge).join('') + '</div>';
  const exampleCategories = !profile.categories?.length ?
   '<div class="sp-chips">' + simulation + ['LQ45', 'IDX30', 'Saham Day Trading'].map(badge).join('') + '</div>' : '';
  const exampleExecutives = [{ Name: 'Ari Contoh', Title: 'Direktur Utama' }, { Name: 'Dina Contoh', Title: 'Direktur Keuangan' }];
  const exampleCommissioners = [{ Name: 'Raka Contoh', Title: 'Komisaris Utama' }, { Name: 'Maya Contoh', Title: 'Komisaris Independen' }];
  const ownershipBlocks = !ownership ? sections.slice(0, 5).map(title => section(title,
   loadFailed ? error('data-sp-ownership-retry') : skeleton)).join('') :
   section(sections[0], insiderTable(data.insiders?.length ? data : sample), data.insiders?.length ? '' : simulation) +
   section(sections[1], '<div class="sp-chips">' + (data.ubo?.length ? data.ubo : sample.ubo).map(name => badge(name.toUpperCase())).join('') + '</div>',
    data.ubo?.length ? '' : simulation) +
   section(sections[2], holderCounts(data.holderCounts?.length ? data : sample), data.holderCounts?.length ? '' : simulation) +
   composition(actualComposition?.length ? actualComposition : sample.composition, settings, !actualComposition?.length) + holders(data, sample, settings);
  const companyBlocks = loading || failed ? sections.slice(5).map(title => section(title,
   failed ? error('data-fund-retry="' + esc(code) + '"') : skeleton)).join('') :
   section(sections[5], company(profile, stock, sample)) +
   section(sections[6], business ? '<p>' + esc(business) + '</p>' : '<p>Layanan untuk konsumen dan bisnis di Indonesia.</p>',
    business ? '' : simulation) +
   section(sections[7], (categories.length ? categoryChips : '') + exampleCategories) +
   '<div class="sp-roster">' + section(sections[8], officers(executives.length ? executives : exampleExecutives), executives.length ? '' : simulation) +
   section(sections[9], officers(commissioners.length ? commissioners : exampleCommissioners), commissioners.length ? '' : simulation) + '</div>';
  return '<div class="sd-company-profile" data-stock-profile="' + esc(code) + '"' +
   (loading || pending ? ' aria-busy="true"' : '') + '>' + ownershipBlocks + companyBlocks + '</div>';
 }

 window.MAPSStockProfile = { panel, view, retry };
})();
