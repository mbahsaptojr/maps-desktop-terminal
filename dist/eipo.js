'use strict';
/*
 * E-IPO (reference: mapping-fitur-e-ipo-desktop.md, EI01–EI14).
 * All issuers below are FICTIONAL demo companies (tickers prefixed so they cannot be
 * confused with listed stocks). Phases are derived from milestone dates relative to
 * today, not a manual status. The order flow for an active offering is a local
 * simulation the reference could not observe; it reserves demo cash and never sends anything.
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rng, rand, dateFmt } = H;
  const ORDERS_KEY = 'maps-eipo-orders-v1';
  const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const UW = [['YP', 'Mirae Asset Sekuritas Indonesia'], ['CC', 'Mandiri Sekuritas'], ['NI', 'BNI Sekuritas'], ['OD', 'BRI Danareksa Sekuritas'], ['LG', 'Trimegah Sekuritas Indonesia'], ['SQ', 'BCA Sekuritas'], ['DX', 'Bahana Sekuritas'], ['GR', 'Panin Sekuritas']];
  const SECTORS = [['Energy', 'Renewable Energy', 'Pembangkit listrik tenaga surya'], ['Consumer', 'Food & Beverage', 'Produsen minuman kemasan'], ['Technology', 'Software', 'Platform perangkat lunak untuk UMKM'], ['Healthcare', 'Hospitals', 'Jaringan klinik dan rumah sakit'], ['Property', 'Real Estate', 'Pengembang kawasan hunian'], ['Industrials', 'Logistics', 'Jasa logistik dan pergudangan'], ['Materials', 'Chemicals', 'Produsen bahan kimia industri'], ['Financials', 'Multifinance', 'Pembiayaan kendaraan']];
  const NAMES = ['Surya Terang', 'Segar Abadi', 'Kode Nusantara', 'Sehat Bersama', 'Griya Lestari', 'Kargo Cepat', 'Kimia Makmur', 'Dana Mobil', 'Bumi Hijau', 'Laut Biru', 'Tani Maju', 'Batik Kreasi', 'Kopi Senja', 'Rumah Pintar', 'Air Jernih', 'Baja Kuat', 'Mitra Medika', 'Sinar Data', 'Jaya Raya Agro', 'Pelita Ritel', 'Gerbang Tol Demo', 'Arunika Media', 'Samudra Tambang', 'Karya Digital'];

  // Offerings: index 0 is in its public-offering window, 1 is upcoming, the rest are past listings.
  const usedCodes = new Set();
  const offerings = NAMES.map((n, i) => {
    const r = rng('ipo' + i), sec = SECTORS[i % SECTORS.length];
    let code = 'X' + n.replace(/[^A-Z]/g, '').padEnd(3, 'Q').slice(0, 3);
    if (usedCodes.has(code)) code = code.slice(0, 3) + String.fromCharCode(65 + i);
    usedCodes.add(code);
    const listing = i === 0 ? day(6) : i === 1 ? day(24) : day(-20 - i * 23);
    const lo = Math.round((100 + r() * 400) / 5) * 5, hi = lo + Math.round((20 + r() * 80) / 5) * 5, final = i === 1 ? null : hi - Math.round(r() * 2) * 5;
    const uws = [UW[i % UW.length], ...(r() > 0.6 ? [UW[(i + 3) % UW.length]] : [])];
    const shares = Math.round((2e8 + r() * 2.8e9) / 1e6) * 1e6;
    const returns = [1, 3, 5, 10, 15, 20].map((d, k) => (r() - 0.3) * 35 * (1 + k * 0.25));
    const ara = r() > 0.45 ? 1 + Math.floor(r() * 5) : 0;
    return {
      id: 'ipo' + i, code, name: `PT ${n} Tbk (demo)`, syariah: r() > 0.4, sector: sec[0], sub: sec[1], business: sec[2],
      address: `Jl. Contoh No. ${10 + i}, Jakarta (fictional)`, website: `example.com/${code.toLowerCase()}`, shares, pct: 10 + r() * 20, lo, hi, final, uws, admin: uws[0],
      stages: [['Penawaran Awal', day(listing ? Math.round((listing - day(0)) / 864e5) - 20 : -20), day(Math.round((listing - day(0)) / 864e5) - 14)], ['Penawaran Umum', day(Math.round((listing - day(0)) / 864e5) - 7), day(Math.round((listing - day(0)) / 864e5) - 4)], ['Penjatahan Efek', day(Math.round((listing - day(0)) / 864e5) - 3)], ['Distribusi Saham', day(Math.round((listing - day(0)) / 864e5) - 1)], ['IPO', listing]],
      ara, returns, last: final ? Math.round(final * (1 + returns[5] / 100 * 1.3)) : null,
      about: `${n} (fictional) adalah perusahaan ${sec[2].toLowerCase()} yang didirikan sebagai entitas demo. Profil ini dibuat untuk memperlihatkan struktur halaman E-IPO dan tidak menggambarkan perusahaan nyata.`
    };
  });
  // Phase is derived from the milestone dates, not stored.
  function phase(o) { const t = Date.now(); if (t < o.stages[0][1].getTime()) return 'Upcoming'; if (t < o.stages[4][1].getTime()) return t >= o.stages[1][1].getTime() && t <= o.stages[1][2].getTime() + 864e5 ? 'Ongoing' : 'Upcoming'; return 'Past'; }
  // Make offering 0 sit inside its public-offering window today for the demo.
  offerings[0].stages = [['Penawaran Awal', day(-10), day(-4)], ['Penawaran Umum', day(-1), day(2)], ['Penjatahan Efek', day(3)], ['Distribusi Saham', day(5)], ['IPO', day(6)]];
  offerings[0].final = offerings[0].hi;

  let orders = [];
  try { orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]'); } catch { orders = []; }
  const saveOrders = () => { try { localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)); } catch { toast('E-IPO orders last for this session only.'); } };
  const reserved = () => orders.filter(o => o.status === 'Menunggu penjatahan').reduce((t, o) => t + o.amount, 0);
  const cashOnHand = () => Math.max(0, (window.MAPSMultiAssetPortfolio?.snapshot?.().availableCash ?? state.cash) - reserved());

  const v = H.view('ipo', { mode: 'Saham e-IPO', phase: 'Ongoing', selected: null, uw: 'YP', uwQ: '', refreshedAt: Date.now(), refreshing: false });

  // ---------- underwriter stats (computed from the same offerings) ----------
  function uwStats() {
    const past = offerings.filter(o => phase(o) === 'Past');
    return UW.map(([code, name]) => {
      const list = past.filter(o => o.uws.some(u => u[0] === code));
      const wins = list.filter(o => o.returns[0] > 0).length;
      return { code, name, list, total: list.length, raised: list.reduce((t, o) => t + o.final * o.shares, 0), wins, winRate: list.length ? wins / list.length * 100 : 0, avgGain: list.length ? list.reduce((t, o) => t + o.returns[0], 0) / list.length : 0, avgAra: list.length ? list.reduce((t, o) => t + o.ara, 0) / list.length : 0 };
    }).sort((a, b) => b.total - a.total || b.raised - a.raised);
  }

  // ---------- render ----------
  const logo = o => `<span class="hub-logo" style="--hue:${H.hash(o.code) % 360}" aria-hidden="true">${o.code.slice(1, 3)}</span>`;
  function left() {
    const modeSel = `<label class="hub-select ipo-mode"><span class="sr-only">Mode</span><select data-hub-select="ipo.mode" aria-label="IPO view">${['Saham e-IPO', 'Underwriters'].map(m => `<option value="${m}" ${m === v.mode ? 'selected' : ''}>${uiText(m==='Saham e-IPO'?'IPO offerings':m)}</option>`).join('')}</select></label>`;
    if (v.mode === 'Underwriters') {
      const q = v.uwQ.toLowerCase(), list = uwStats().filter(u => !q || (u.code + ' ' + u.name).toLowerCase().includes(q));
      return `${modeSel}<div class="hub-row ipo-uw-tools"><label class="pf-search">${icon('search')}<input id="ipo-uw-q" type="search" placeholder="Search underwriter" value="${esc(v.uwQ)}" aria-label="Search underwriter"></label><button class="icon-btn small" data-ipo-refresh aria-label="Refresh underwriter data" title="Refresh underwriter data">${icon(v.refreshing ? 'loader' : 'refresh-cw')}</button></div><p class="hub-note ipo-pad">Last updated ${new Date(v.refreshedAt).toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta' })} WIB · computed from ${offerings.filter(o => phase(o) === 'Past').length} demo listings</p><ul class="ipo-list">${list.map((u, i) => `<li><button class="ipo-card ${u.code === v.uw ? 'active' : ''}" data-hub-set="ipo.uw" data-value="${u.code}"><span class="ipo-rank">#${i + 1}</span><span class="grow"><b>${u.code}</b> <small>${esc(u.name)}</small>${i === 0 ? '<span class="tag demo">Top Underwriter</span>' : ''}<span class="ipo-uw-stats"><span>Total IPOs <b>${u.total}</b></span><span>Raised <b>${compact(u.raised)}</b></span><span>Win Rate 1D <b>${fmt(u.winRate, 0)}%</b> <small>(${u.wins}/${u.total})</small></span><span>Avg Gain <b class="${tone(u.avgGain)}">${signedPct(u.avgGain)}</b></span></span></span></button></li>`).join('') || `<li>${H.empty('No underwriter found')}</li>`}</ul>`;
    }
    const list = offerings.filter(o => phase(o) === v.phase).sort((a, b) => v.phase === 'Past' ? b.stages[4][1] - a.stages[4][1] : a.stages[4][1] - b.stages[4][1]);
    return `${modeSel}<div class="ipo-cash"><span>${icon('wallet')}Cash on Hand</span><b>${money(Math.round(cashOnHand()))}</b><small class="hub-note">Available cash less reserved E-IPO orders${reserved() ? ` (${money(reserved())} reserved)` : ''}</small></div><button class="btn small ipo-uw-link" data-hub-set="ipo.mode" data-value="Underwriters">${icon('award')}View underwriters</button>
      <div class="hub-seg ipo-phase">${['Ongoing', 'Upcoming', 'Past'].map(p => `<button data-hub-set="ipo.phase" data-value="${p}" class="${p === v.phase ? 'active' : ''}">${p} <small>${offerings.filter(o => phase(o) === p).length}</small></button>`).join('')}</div>
      <ul class="ipo-list">${list.map(o => `<li><button class="ipo-card ${o.id === v.selected ? 'active' : ''}" data-hub-set="ipo.selected" data-value="${o.id}">${logo(o)}<span class="grow"><span class="hub-row"><b>${o.code}</b>${o.syariah ? '<span class="tag">Syariah</span>' : ''}</span><small>${esc(o.name)}</small><small class="hub-note">IPO · ${dateFmt(o.stages[4][1])}</small></span><b>${o.final ? fmt(o.final) : fmt(o.lo) + '–' + fmt(o.hi)}</b></button></li>`).join('') || `<li><div class="hub-empty">${icon('rocket')}<strong>No IPO offerings</strong><span>Offerings in this phase will appear here.</span></div></li>`}</ul>`;
  }
  function timeline(o) {
    const t = Date.now();
    return `<ol class="ipo-timeline">${o.stages.map(([name, start, end], i) => { const done = (end || start).getTime() < t, active = !done && start.getTime() <= t; const price = i === 0 ? `Rp${fmt(o.lo)} – Rp${fmt(o.hi)}` : i === 1 && o.final ? `Rp${fmt(o.final)}` : ''; return `<li class="${done ? 'done' : active ? 'active' : ''}"><span class="ipo-dot">${done ? icon('check') : i === 4 ? icon('party-popper') : ''}</span><div><b>${({'Penawaran Awal':'Book Build of e-IPO','Penawaran Umum':'Public Offering','Penjatahan Efek':'Allocation','Distribusi Saham':'Share Distribution'})[name] || name}</b>${price ? `<span>${price}</span>` : ''}<small class="hub-note">${end ? dateFmt(start) + ' – ' + dateFmt(end) : dateFmt(start)}${done ? ' · Completed' : active ? ' · In progress' : ''}</small></div></li>`; }).join('')}</ol>`;
  }
  function offeringDetail(o) {
    const ph = phase(o), my = orders.filter(x => x.offering === o.id);
    const meta = [['Code', o.code], ['Sector', o.sector], ['Subsector', o.sub], ['Business activity', o.business], ['Address', o.address], ['Website', `<span>${esc(o.website)}</span>`], ['Offer size (lots)', fmt(o.shares / 100) + ' lot'], ['Share capital offered', fmt(o.pct, 2) + '%'], ['Admin participant', `<span class="chip">${o.admin[0]} · ${esc(o.admin[1])}</span>`], ['Underwriters', o.uws.map(u => `<button class="chip" data-ipo-uw="${u[0]}">${u[0]} · ${esc(u[1])}</button>`).join(' ')]];
    const orderBox = ph === 'Ongoing' ? `<div class="ipo-order">${my.length ? my.map(x => `<div class="hub-row ipo-my"><span class="grow"><b>Your order · ${fmt(x.lot)} lot @ Rp${fmt(x.price)}</b><small class="hub-note">${money(x.amount)} reserved · ${uiText(x.status==='Menunggu penjatahan'?'Awaiting allocation':x.status)}</small></span>${x.status === 'Menunggu penjatahan' ? `<button class="btn small danger" data-ipo-cancel="${x.id}">Cancel</button>` : ''}</div>`).join('') : ''}<button class="btn orange" data-ipo-order="${o.id}">${icon('shopping-cart')}Place IPO order</button><small class="hub-note">Simulated order · closes ${dateFmt(o.stages[1][2])}. Read the prospectus first.</small></div>` : '';
    return `<div class="ipo-detail-head">${logo(o)}<div class="grow"><div class="hub-row"><h2>${o.code}</h2>${o.syariah ? '<span class="tag">Syariah</span>' : ''}<span class="tag">${ph}</span></div><span class="hub-note">${esc(o.name)}</span></div>${H.demoTag('FICTIONAL ISSUER')}</div>
      <button class="ipo-unbox" data-ipo-unbox>${icon('circle-play')}<span><b>Unboxing ${o.code}</b><small>Learn about the ${o.code} offering</small></span>${icon('chevron-right')}</button>${orderBox}
      <h3 class="ba-sub">Timeline</h3>${timeline(o)}<h3 class="ba-sub">About ${o.code}</h3><p class="ipo-about">${esc(o.about)}</p>
      <dl class="ipo-meta">${meta.map(([k, val]) => `<div><dt>${k}</dt><dd>${val.startsWith('<') ? val : esc(val)}</dd></div>`).join('')}</dl>
      <h3 class="ba-sub">Prospectus</h3><div class="hub-row ipo-docs"><button class="btn small" data-ipo-doc="Prospektus">${icon('file-text')}Prospectus</button><button class="btn small" data-ipo-doc="Ringkasan Prospektus">${icon('file-text')}Prospectus summary</button></div>
      ${ph === 'Past' ? `<div class="ipo-after"><h3 class="ba-sub">Performance since IPO</h3><dl class="mk-stats">${['1D', '3D', '5D', '10D', '15D', '20D'].map((d, i) => `<div><dt>${d}</dt><dd class="${tone(o.returns[i])}">${signedPct(o.returns[i])}</dd></div>`).join('')}</dl><button class="btn" data-ipo-detail="${o.id}">${icon('chart-candlestick')}View IPO details</button></div>` : ''}`;
  }
  function uwDetail() {
    const u = uwStats().find(x => x.code === v.uw) || uwStats()[0];
    const rows = u.list, avg = k => rows.length ? rows.reduce((t, o) => t + (k === 'ara' ? o.ara : k === 'since' ? (o.last / o.final - 1) * 100 : o.returns[k]), 0) / rows.length : 0;
    return `<div class="ipo-detail-head"><div class="grow"><h2>${u.code} · ${esc(u.name)}</h2><span class="hub-note">Statistics from demo listings only</span></div></div><dl class="mk-stats ipo-uw-sum"><div><dt>Avg ARA Streak</dt><dd>${fmt(u.avgAra, 1)}</dd></div><div><dt>Total IPOs</dt><dd>${u.total}</dd></div><div><dt>Total Raised</dt><dd>${compact(u.raised)}</dd></div><div><dt>Win Rate 1D</dt><dd>${fmt(u.winRate, 0)}% <small>(${u.wins} of ${u.total})</small></dd></div><div><dt>Avg Gain First-day</dt><dd class="${tone(u.avgGain)}">${signedPct(u.avgGain)}</dd></div></dl>
      ${rows.length ? `<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Code</th><th>ARA</th>${['1D', '3D', '5D', '10D', '15D', '20D'].map(d => `<th>${d}</th>`).join('')}<th>% Since IPO</th><th>IPO Price</th><th>Last Price</th></tr></thead><tbody>${rows.map(o => `<tr><td><button class="link-btn" data-ipo-goto="${o.id}">${o.code}</button></td><td>${o.ara || '—'}</td>${o.returns.map(x => `<td class="${tone(x)}">${signedPct(x)}</td>`).join('')}<td class="${tone(o.last - o.final)}">${signedPct((o.last / o.final - 1) * 100)}</td><td>${fmt(o.final)}</td><td>${fmt(o.last)}</td></tr>`).join('')}<tr class="ipo-avg"><td>Average</td><td>${fmt(avg('ara'), 1)}</td>${[0, 1, 2, 3, 4, 5].map(i => `<td class="${tone(avg(i))}">${signedPct(avg(i))}</td>`).join('')}<td class="${tone(avg('since'))}">${signedPct(avg('since'))}</td><td colspan="2">n = ${rows.length}</td></tr></tbody></table></div>` : H.empty('No listings for this underwriter')}
      `;
  }
  function page() {
    if (v.mode === 'Saham e-IPO') { const vis = offerings.filter(o => phase(o) === v.phase); if (!vis.some(o => o.id === v.selected)) v.selected = vis[0]?.id || null; }
    const o = offerings.find(x => x.id === v.selected);
    const right = v.mode === 'Underwriters' ? uwDetail() : o ? offeringDetail(o) : `<div class="hub-empty">${icon('rocket')}<strong>No IPO offerings</strong><span>Offerings in this phase will appear here.</span></div>`;
    return `<div class="hub-page ipo-page">${MAPSWidgets.guideTabs()}<div class="content-page"><div class="ipo-layout"><aside class="panel ipo-side" data-keep-scroll="ipo-side">${left()}</aside><section class="panel ipo-detail" data-keep-scroll="ipo-detail">${right}</section></div></div></div>`;
  }

  // ---------- order dialog ----------
  function orderDialog(o) {
    const price = o.final || o.hi;
    modal(uiText('IPO order') + ' · ' + o.code, `<form id="ipo-form" class="hub-form"><div class="hub-row">${logo(o)}<div><b>${o.code}</b><div class="hub-note">${esc(o.name)}</div></div></div>
      <div class="hub-field"><span>Offering price</span><input type="number" name="price" value="${price}" readonly aria-label="Offering price"></div>
      <div class="hub-field"><span>Quantity (lots)</span><input type="number" name="lot" min="1" step="1" value="10" aria-label="Quantity (lots)"></div>
      <div class="ipo-est" id="ipo-est"></div>
      <label class="hub-row ipo-consent"><input type="checkbox" name="consent"> I have read the prospectus and understand the risks of this offering.</label>
      <p class="hub-note">Simulated order. Cash for unallocated shares is released after allocation.</p></form>`, btn('Cancel', 'close', '') + `<button class="btn primary" data-ipo-confirm="${o.id}">Submit IPO order</button>`);
    updateEstimate(o);
  }
  function updateEstimate(o) {
    const f = overlay.querySelector('#ipo-form'); if (!f) return;
    const lot = Math.floor(Number(f.lot.value)), amount = lot * 100 * Number(f.price.value), ok = lot >= 1 && amount <= cashOnHand();
    overlay.querySelector('#ipo-est').innerHTML = `<div class="hub-row wl-ks"><span>Estimated cost</span><b>${money(amount || 0)}</b></div><div class="hub-row wl-ks"><span>Cash on Hand</span><b>${money(Math.round(cashOnHand()))}</b></div>${lot >= 1 && !ok ? '<p class="up">Insufficient cash for this quantity.</p>' : ''}`;
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    const t = e.target, el = s => t.closest(s); let b;
    if ((b = el('[data-ipo-order]'))) { orderDialog(offerings.find(o => o.id === b.dataset.ipoOrder)); return; }
    if ((b = el('[data-ipo-confirm]'))) {
      const o = offerings.find(x => x.id === b.dataset.ipoConfirm), f = overlay.querySelector('#ipo-form');
      const lot = Math.floor(Number(f.lot.value)), price = Number(f.price.value), amount = lot * 100 * price;
      if (!(lot >= 1)) { toast('Enter the order quantity.'); return; }
      if (!f.consent.checked) { toast('Confirm that you have read the prospectus.'); return; }
      if (amount > cashOnHand()) { toast('Insufficient cash.'); return; }
      orders.push({ id: crypto.randomUUID(), offering: o.id, lot, price, amount, status: 'Menunggu penjatahan', at: Date.now() }); saveOrders(); closeModal(); H.rerender();
      toast('IPO order submitted.'); return;
    }
    if ((b = el('[data-ipo-cancel]'))) { const x = orders.find(y => y.id === b.dataset.ipoCancel); modal('Cancel IPO order?', `<p>Canceling this order for ${fmt(x.lot)} lots releases ${money(x.amount)}.</p>`, btn('Back', 'close', '') + `<button class="btn danger" data-ipo-cancel-ok="${x.id}">Cancel order</button>`); return; }
    if ((b = el('[data-ipo-cancel-ok]'))) { orders = orders.filter(y => y.id !== b.dataset.ipoCancelOk); saveOrders(); closeModal(); H.rerender(); toast('IPO order canceled.'); return; }
    if ((b = el('[data-ipo-doc]'))) { modal(uiText(b.dataset.ipoDoc === 'Ringkasan Prospektus' ? 'Prospectus summary' : 'Prospectus'), '<p class="hub-note">No prospectus is available for this fictional issuer.</p>', btn('Close', 'close', 'primary')); return; }
    if (el('[data-ipo-unbox]')) { modal('Unboxing', '<p>Short educational explainer about how to read an IPO: business model, use of proceeds, valuation range and lock-up. Demo content.</p>', btn('Close', 'close', 'primary')); return; }
    if ((b = el('[data-ipo-uw]'))) { v.mode = 'Underwriters'; v.uw = b.dataset.ipoUw; H.rerender(); return; }
    if ((b = el('[data-ipo-goto]'))) { v.mode = 'Saham e-IPO'; v.phase = 'Past'; v.selected = b.dataset.ipoGoto; H.rerender(); return; }
    if ((b = el('[data-ipo-detail]'))) { const o = offerings.find(x => x.id === b.dataset.ipoDetail); modal(o.code + ' · after listing', `<dl class="mk-stats">${[['IPO Price', fmt(o.final)], ['Last Price', fmt(o.last)], ['Since IPO', signedPct((o.last / o.final - 1) * 100)], ['ARA streak', o.ara || '—']].map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>${H.lineChart([{ values: Array.from({ length: 30 }, (_, i) => o.final * (1 + (o.returns[Math.min(5, Math.floor(i / 5))] / 100) * (i / 30) + rand(o.code + i, -0.03, 0.03))), color: 'var(--orange)' }], { w: 400, h: 140, area: true, ariaLabel: o.code + ' price since IPO', format: x => fmt(x) })}<p class="hub-note">Listed stocks open their workspace from here; this fictional issuer shows a demo summary instead.</p>`, btn('Close', 'close', 'primary')); return; }
    if (el('[data-ipo-refresh]')) { v.refreshing = true; H.rerender(); setTimeout(() => { v.refreshing = false; v.refreshedAt = Date.now(); if (state.page === 'eipo') H.rerender(); toast('Underwriter data refreshed from the same demo snapshot.'); }, 600); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'ipo-uw-q') { const pos = e.target.selectionStart; v.uwQ = e.target.value; H.rerender(); const q = document.getElementById('ipo-uw-q'); q?.focus(); q?.setSelectionRange(pos, pos); }
    if (e.target.closest?.('#ipo-form')) { const id = overlay.querySelector('[data-ipo-confirm]')?.dataset.ipoConfirm; updateEstimate(offerings.find(o => o.id === id)); }
  });

  window.MAPSEipo = { page, offerings, phase };
})();
