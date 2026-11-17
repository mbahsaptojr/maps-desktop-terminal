'use strict';
/*
 * Fast Trade: set the lot once, then buy or sell straight from a price ladder.
 * One component, three placements:
 *   - dock    : right-hand panel beside the workspace (topbar ⚡ or a stock's menu)
 *   - widget  : "Fast Trade" in the workspace widget library
 *   - mobile  : a phone-frame preview of the same flow (from the panel header)
 * Orders go to the app's simulated account (state.orders via createOrder/persist), so they
 * also appear in Order center and Portfolio. Nothing is sent to a broker.
 *
 * Ladder columns: Buy · Bid lot · Price · Offer lot · Sell. Price levels stay where they
 * are while prices tick; "Ke Last Price" re-centres. Own orders are markers on their level
 * (total remaining lot, order count). Click a marker for details, amend or withdraw;
 * on desktop a marker can also be dragged to a new price.
 */
(() => {
  const KEY = 'maps-fast-trade-v1', automated = !!navigator.webdriver;
  const defaults = { confirm: true, levels: 15, offline: false, halt: false, dockW: 392 };
  let settings = { ...defaults };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* defaults */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* session only */ } };
  const inst = new Map(); // key -> per-panel UI state
  let dockCode = null, mobileCode = null, dragging = null, dockMax = false, resizing = null;
  const T = () => MAPSDemoTrading;
  const isOpen = o => ['Open', 'Partial'].includes(o.status);
  const st = code => stocks.find(s => s.code === code);
  const rp = v => 'Rp' + fmt(Math.round(v));
  const get = key => { if (!inst.has(key)) inst.set(key, { lot: '', mode: 'Reguler', market:'Regular', sel: null, anchor: null, sheet: null, busy: null, msg: null, err: null, settings: false, rt: false, scroll: null, center: true, loaded: automated, tab: 'Fast' }); return inst.get(key); };
  const myOrders = code => state.orders.filter(o => o.code === code && isOpen(o));
  const limit = () => state.cash - T().reserved(state);

  // ---------- market depth (deterministic demo volumes that breathe with the live simulation) ----------
  function depth(s, p, i) {
    const base = 40 + (MAPSHub.hash(s.code + ':' + p) % 4200);
    return window.MAPSLive ? MAPSLive.lot(s.code, i, base) : base;
  }
  function levels(s, k) {
    if (k.anchor === null || !st(s.code)) k.anchor = s.price;
    const up = [], down = [k.anchor];
    let p = k.anchor;
    for (let i = 0; i < settings.levels; i++) { p = T().stepPrice(p, 1); up.unshift(p); }
    p = k.anchor;
    for (let i = 0; i < settings.levels && p > 1; i++) { p = T().stepPrice(p, -1); down.push(p); }
    return [...up, ...down];
  }

  // ---------- rendering ----------
  function banner(s, k) {
    if (settings.offline) return `<div class="ft-banner err" role="alert">${icon('wifi-off')}<div><strong>Koneksi terputus</strong><span>Mencoba menyambung ulang… Kirim, ubah dan withdraw dinonaktifkan sampai tersambung.</span></div></div>`;
    if (settings.halt) return `<div class="ft-banner warn" role="status">${icon('octagon-pause')}<div><strong>Pasar tidak menerima order ${s.code}</strong><span>Simulasi suspensi/penghentian sementara. Tombol Beli dan Jual dinonaktifkan.</span></div></div>`;
    const q = typeof sessionInfo === 'function' ? sessionInfo() : null;
    if (q && /closed|break|istirahat/i.test(q.label + ' ' + q.phase)) return `<div class="ft-banner info">${icon('clock')}<div><span>${esc(q.label)} · order disimpan dan dikirim otomatis saat sesi berikutnya dibuka (${esc(q.next || '08:45 WIB')}).</span></div></div>`;
    return '';
  }
  const disabled = () => settings.offline || settings.halt;
  function capacity(s, k) {
    const p = k.sel?.price || s.price, maxBuy = Math.max(0, Math.floor(limit() / (p * 100 * (1 + T().fee('Buy'))))), maxSell = Math.max(0, T().available(state, s.code));
    return `<div class="ft-cap"><div><small>Cash</small><strong>${rp(state.cash)}</strong></div><div><small>Batas transaksi</small><strong>${rp(Math.max(0, limit()))}</strong><em>maks ${fmt(maxBuy)} lot @${fmt(p)}</em></div><div><small>Maks jual</small><strong>${fmt(maxSell)} lot</strong><em>tersedia</em></div></div>`;
  }
  function marker(side, price, orders, k) {
    const rem = orders.reduce((t, o) => t + o.lot - o.filled, 0), partial = orders.some(o => o.filled > 0), busy = k.busy && orders.some(o => k.busy.ids?.includes(o.id));
    return `<button class="ft-marker ${side.toLowerCase()} ${partial ? 'partial' : ''} ${busy ? 'busy' : ''}" data-ft-marker="${side}" data-ft-price="${price}" draggable="${!disabled()}" title="${orders.length} order ${side === 'Buy' ? 'beli' : 'jual'} · sisa ${fmt(rem)} lot${partial ? ' · sebagian match' : ''} · klik untuk detail${disabled() ? '' : ', seret untuk ubah harga'}">${busy ? '<i class="ft-spin"></i>' : ''}${fmt(rem)}${orders.length > 1 ? `<sup>×${orders.length}</sup>` : ''}</button>`;
  }
  function confirmRow(s, k) {
    const { side, price } = k.sel, lot = Number(k.lot), gross = price * lot * 100, est = gross * (side === 'Buy' ? 1 + T().fee('Buy') : 1 - T().fee('Sell'));
    const sending = k.busy?.kind === 'send';
    return `<tr class="ft-confirm ${side.toLowerCase()}"><td colspan="5"><div><span class="ft-confirm-text"><b>${side === 'Buy' ? 'Beli' : 'Jual'} ${fmt(lot)} lot</b> · ${k.sel.market||'Regular'} · ${rp(price)} · Est. ${side === 'Buy' ? 'biaya' : 'hasil'} ${rp(est)}</span><span class="ft-confirm-actions">${sending ? `<span class="ft-sending"><i class="ft-spin"></i>Mengirim…</span>` : `<button class="btn small" data-ft-cancel>Batal</button><button class="btn small ${side.toLowerCase()}" data-ft-send>${side === 'Buy' ? 'Konfirmasi Beli' : 'Konfirmasi Jual'}</button>`}</span></div></td></tr>`;
  }
  function rows(s, k) {
    const mine = myOrders(s.code), bestAsk = T().stepPrice(s.price, 1);
    return levels(s, k).map((p, i) => {
      const buys = mine.filter(o => o.side === 'Buy' && o.price === p), sells = mine.filter(o => o.side === 'Sell' && o.price === p);
      const bid = p <= s.price ? depth(s, p, i) : null, ask = p >= bestAsk ? depth(s, p, i) : null;
      const last = p === s.price, sel = k.sel?.price === p, tone = p > s.prev ? 'up' : p < s.prev ? 'down' : '';
      const act = (side, mini) => `<button class="ft-act ${mini ? 'mini' : ''}" data-ft-act="${side}" data-ft-price="${p}" ${disabled() ? 'disabled' : ''} aria-label="${mini ? 'Tambah order ' : ''}${side === 'Buy' ? 'Beli' : 'Jual'} di ${fmt(p)}" title="${mini ? 'Tambah order di harga ini' : ''}">${mini ? '+' : side === 'Buy' ? 'B' : 'S'}</button>`;
      const cell = (side, orders) => orders.length ? `<span class="ft-cell">${side === 'Sell' ? act(side, true) : ''}${marker(side, p, orders, k)}${side === 'Buy' ? act(side, true) : ''}</span>` : act(side);
      const row = `<tr class="ft-row ${last ? 'last' : ''} ${sel ? 'sel ' + k.sel.side.toLowerCase() : ''}" data-ft-row="${p}"><td class="ft-buy">${cell('Buy', buys)}</td><td class="ft-bid">${bid === null ? '' : `<span class="ft-vol" style="--w:${Math.min(100, bid / 45)}%">${fmt(bid)}</span>`}</td><td class="ft-price ${tone}">${last ? '<i class="ft-last" aria-label="Last price">▸</i>' : ''}${fmt(p)}</td><td class="ft-ask">${ask === null ? '' : `<span class="ft-vol" style="--w:${Math.min(100, ask / 45)}%">${fmt(ask)}</span>`}</td><td class="ft-sell">${cell('Sell', sells)}</td></tr>`;
      return row + (sel ? confirmRow(s, k) : '');
    }).join('');
  }
  function totals(s, k) {
    const mine = myOrders(s.code), sum = side => mine.filter(o => o.side === side).reduce((t, o) => t + o.lot - o.filled, 0);
    const lv = levels(s, k), bestAsk = T().stepPrice(s.price, 1);
    const bid = lv.reduce((t, p, i) => t + (p <= s.price ? depth(s, p, i) : 0), 0), ask = lv.reduce((t, p, i) => t + (p >= bestAsk ? depth(s, p, i) : 0), 0);
    return `<tr><td class="ft-buy"><b>${fmt(sum('Buy'))}</b></td><td class="ft-bid">${fmt(bid)}</td><td class="ft-price">Total</td><td class="ft-ask">${fmt(ask)}</td><td class="ft-sell"><b>${fmt(sum('Sell'))}</b></td></tr>`;
  }
  function sheet(s, k) {
    const sh = k.sheet; if (!sh) return '';
    const list = myOrders(s.code).filter(o => o.side === sh.side && o.price === sh.price);
    if (sh.mode === 'amend') {
      const o = state.orders.find(x => x.id === sh.id); if (!o) return '';
      const busy = k.busy?.kind === 'amend';
      return `<div class="ft-sheet" role="dialog" aria-label="Ubah order"><div class="ft-sheet-head"><strong>Ubah order ${o.side === 'Buy' ? 'beli' : 'jual'} · ${o.code}</strong><button class="icon-btn small" data-ft-sheet-close aria-label="Tutup">${icon('x')}</button></div>
        <div class="ft-sheet-body"><div class="ft-field"><label>Harga</label><div class="ft-stepper"><button data-ft-amend-step="-1" aria-label="Turunkan harga">−</button><input id="ft-amend-price" inputmode="numeric" value="${sh.price2}"><button data-ft-amend-step="1" aria-label="Naikkan harga">+</button></div></div>
        <div class="ft-field"><label>Total lot (sudah match ${fmt(o.filled)})</label><input id="ft-amend-lot" inputmode="numeric" value="${sh.lot2}"></div>
        <p class="tiny muted" data-ft-amend-est>Sisa setelah diubah: <b>${fmt(Math.max(0, Number(sh.lot2) - o.filled))} lot</b> · Est. ${rp(Number(sh.price2) * Math.max(0, Number(sh.lot2) - o.filled) * 100)}</p>${sh.err ? `<p class="ft-err" role="alert">${esc(sh.err)}</p>` : ''}</div>
        <div class="ft-sheet-foot"><button class="btn small" data-ft-sheet-back>Kembali</button><button class="btn small primary" data-ft-amend-send ${busy || disabled() ? 'disabled' : ''}>${busy ? '<i class="ft-spin"></i>Memproses…' : 'Kirim perubahan'}</button></div></div>`;
    }
    if (!list.length) return '';
    return `<div class="ft-sheet" role="dialog" aria-label="Order pada harga ${fmt(sh.price)}"><div class="ft-sheet-head"><strong>${list.length} order ${sh.side === 'Buy' ? 'beli' : 'jual'} · ${fmt(sh.price)}</strong><button class="icon-btn small" data-ft-sheet-close aria-label="Tutup">${icon('x')}</button></div>
      <ul class="ft-orders">${list.map(o => { const busy = k.busy?.ids?.includes(o.id); return `<li class="ft-order" data-ft-swipe="${o.id}"><div class="ft-order-main"><div><span class="ft-side ${o.side.toLowerCase()}">${o.side === 'Buy' ? 'Beli' : 'Jual'}</span><b>${fmt(o.price)}</b><small>${esc(o.id)} · ${esc(o.time)}</small></div><dl><div><dt>Lot awal</dt><dd>${fmt(o.lot)}</dd></div><div><dt>Match</dt><dd>${fmt(o.filled)}</dd></div><div><dt>Sisa</dt><dd>${fmt(o.lot - o.filled)}</dd></div><div><dt>Status</dt><dd>${busy ? '<i class="ft-spin"></i>' + esc(k.busy.label) : o.status === 'Partial' ? 'Sebagian match' : 'Antri'}</dd></div></dl><div class="ft-order-actions"><button class="btn small" data-ft-amend="${o.id}" ${busy || disabled() ? 'disabled' : ''}>Ubah order</button><button class="btn small danger" data-ft-withdraw="${o.id}" ${busy || settings.offline ? 'disabled' : ''}>Withdraw</button></div></div><button class="ft-swipe-action" data-ft-withdraw="${o.id}" tabindex="-1">Withdraw</button></li>`; }).join('')}</ul>
      <p class="tiny muted ft-sheet-hint">${'ontouchstart' in window || k.variant === 'mobile' ? 'Geser order ke kiri untuk withdraw cepat.' : 'Tip: seret marker di ladder ke harga lain untuk mengubah harga.'}</p></div>`;
  }
  function settingsMenu(k) {
    if (!k.settings) return '';
    const sw = (key, label, hint) => `<label class="ft-switch"><input type="checkbox" data-ft-setting="${key}" ${settings[key] ? 'checked' : ''}><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span></label>`;
    return `<div class="ft-settings" role="dialog" aria-label="Pengaturan Fast Trade"><h4>Pengaturan Fast Trade</h4>${sw('confirm', 'Konfirmasi sebelum kirim', 'Disarankan. Jika dimatikan, order langsung dikirim saat sisi Beli/Jual ditekan.')}
      <div class="ft-field"><label>Jumlah level harga per sisi</label><div class="hub-seg">${[10, 15, 25].map(n => `<button class="${settings.levels === n ? 'active' : ''}" data-ft-levels="${n}">${n}</button>`).join('')}</div></div>
      <h4>Simulasi kondisi (mockup)</h4>${sw('offline', 'Koneksi terputus')}${sw('halt', 'Pasar tidak menerima order')}
      ${k.variant !== 'mobile' ? `<button class="btn small" data-ft-mobile>${icon('smartphone')}Pratinjau mobile</button>` : ''}</div>`;
  }
  function panel(code, key, variant = 'widget') {
    const s = st(code); if (!s) return '<div class="empty"><strong>Pilih saham</strong></div>';
    const k = get(key); k.variant = variant; if (k.code !== code) { Object.assign(k, { code, anchor: null, sel: null, sheet: null, msg: null, err: null, center: true, loaded: automated }); }
    if (!k.loaded) { setTimeout(() => { k.loaded = true; refresh(); }, 450); }
    const head = variant === 'mobile'
      ? `<div class="ft-m-top"><button class="icon-btn small" data-ft-mobile-close aria-label="Kembali">${icon('arrow-left')}</button>${MAPSHub.logo(s)}<div class="ft-id"><button class="sd-stock-link" data-detail-stock="${s.code}">${s.code}</button><span data-ft-live-px>${fmt(s.price)} ${changeText(s)}</span></div><button class="icon-btn small" data-ft-info="${s.code}" aria-label="Info saham">${icon('info')}</button></div><div class="ft-m-tabs" role="tablist">${['Beli', 'Jual', 'Fast'].map(t => `<button role="tab" class="${k.tab === t ? 'active' : ''}" aria-selected="${k.tab === t}" data-ft-tab="${t}">${t}</button>`).join('')}</div>`
      : `<div class="ft-head"><div class="ft-title">${icon('zap')}<strong>Fast Trade</strong></div><div class="hub-row"><button class="icon-btn small ${k.settings ? 'active' : ''}" data-ft-settings aria-label="Pengaturan Fast Trade" aria-expanded="${k.settings}">${icon('settings')}</button>${variant === 'dock' ? `<button class="icon-btn small" data-ft-expand aria-pressed="${dockMax}" aria-label="${dockMax ? 'Kecilkan panel' : 'Perluas panel'}" title="${dockMax ? 'Kecilkan (Esc)' : 'Perluas panel'}">${icon(dockMax ? 'minimize-2' : 'maximize-2')}</button><button class="icon-btn small" data-ft-close aria-label="Tutup Fast Trade">${icon('x')}</button>` : ''}</div></div>
         <div class="ft-identity">${MAPSHub.logo(s)}<div class="ft-id"><button class="sd-stock-link" data-detail-stock="${s.code}">${s.code}</button><span>${esc(s.name)}</span></div><div class="ft-px" data-ft-live-px>${fmt(s.price)} ${changeText(s)}</div></div>`;
    if (variant === 'mobile' && k.tab !== 'Fast') return `<div class="ft ft-mobile" data-ft-key="${key}" data-ft-code="${code}">${head}<div class="empty"><strong>Form ${k.tab.toLowerCase()} standar</strong><p>Tab ini memakai tiket order biasa. Fast Trade ada di tab Fast.</p><button class="btn ${k.tab === 'Beli' ? 'buy' : 'sell'}" data-ft-ticket="${k.tab === 'Beli' ? 'Buy' : 'Sell'}">Buka tiket ${k.tab.toLowerCase()}</button></div></div>`;
    const lotBad = k.err === 'lot';
    const controls = `<div class="ft-controls"><label class="ft-market">Market ${orderMarketSelect('ft-market-'+key,k.market,'data-ft-market')}</label><div class="hub-seg ft-mode" role="group" aria-label="Mode transaksi">${['Reguler', 'Intraday'].map(m => `<button class="${k.mode === m ? 'active' : ''}" data-ft-mode="${m}" title="${m === 'Intraday' ? 'Ditutup di hari yang sama (label simulasi)' : 'Order reguler'}">${m}</button>`).join('')}</div>
      <div class="ft-lot ${lotBad ? 'bad' : ''}"><label for="ft-lot-${key}">Lot</label><button data-ft-lot-step="-1" aria-label="Kurangi lot">−</button><input id="ft-lot-${key}" data-ft-lot inputmode="numeric" placeholder="Min. 1" value="${esc(String(k.lot))}" aria-invalid="${lotBad}"><button data-ft-lot-step="1" aria-label="Tambah lot">+</button></div></div>`;
    const msg = lotBad ? { tone: 'err', text: 'Isi jumlah lot terlebih dahulu.' } : k.msg;
    const body = !k.loaded
      ? `<div class="ft-skeleton" aria-busy="true" aria-label="Memuat data">${Array.from({ length: 10 }, () => '<i></i>').join('')}</div>`
      : `<div class="ft-main"><div class="ft-main-l"><div class="ft-ladder-wrap"><div class="ft-ladder-scroll" data-ft-scroll><table class="ft-ladder" aria-label="Price ladder ${s.code}"><thead><tr><th class="ft-buy">Beli</th><th>Lot bid</th><th>Harga</th><th>Lot offer</th><th class="ft-sell">Jual</th></tr></thead><tbody data-ft-rows>${rows(s, k)}</tbody><tfoot data-ft-totals>${totals(s, k)}</tfoot></table></div><button class="ft-golast" data-ft-golast hidden>${icon('crosshair')}Ke Last Price</button></div>
        <div class="ft-bulk"><button class="btn small" data-ft-withdraw-all="Buy" ${myOrders(code).some(o => o.side === 'Buy') && !settings.offline ? '' : 'disabled'}>Withdraw All Buy</button><button class="btn small" data-ft-withdraw-all="Sell" ${myOrders(code).some(o => o.side === 'Sell') && !settings.offline ? '' : 'disabled'}>Withdraw All Sell</button></div></div>
        <div class="ft-main-r">${variant !== 'mobile' ? activeList(s, k) : ''}
        ${variant !== 'mobile' ? `<div class="ft-rt"><button class="ft-rt-head" data-ft-rt aria-expanded="${k.rt}">${icon('activity')}Running trade ${s.code}${icon(k.rt ? 'chevron-up' : 'chevron-down')}</button>${k.rt ? `<ul class="ft-rt-list" data-ft-rt-list>${tape(s)}</ul>` : ''}</div>` : ''}</div></div>`;
    return `<div class="ft ft-${variant}" data-ft-key="${key}" data-ft-code="${code}">${head}${variant === 'mobile' ? `<div class="ft-m-sub">${controls.replace('ft-controls', 'ft-controls ft-m-controls')}</div>` : controls}${settingsMenu(k)}${banner(s, k)}<div data-ft-cap>${capacity(s, k)}</div>${msg ? `<div class="ft-msg ${msg.tone}" role="${msg.tone === 'err' ? 'alert' : 'status'}">${icon(msg.tone === 'err' ? 'circle-alert' : msg.tone === 'ok' ? 'circle-check' : 'info')}<span>${msg.text}</span></div>` : ''}${body}${sheet(s, k)}</div>`;
  }
  function activeList(s, k) {
    const list = myOrders(s.code).sort((a, b) => b.price - a.price);
    return `<div class="ft-active"><div class="ft-active-head">${icon('list-checks')}Order aktif ${s.code}<span>${list.length}</span></div>${list.length ? `<ul>${list.map(o => `<li><span class="ft-side ${o.side.toLowerCase()}">${o.side === 'Buy' ? 'Beli' : 'Jual'}</span><b>${fmt(o.price)}</b><span>${fmt(o.lot - o.filled)} / ${fmt(o.lot)} lot</span><em>${o.status === 'Partial' ? 'Sebagian' : 'Antri'}</em><button class="btn small" data-ft-marker="${o.side}" data-ft-price="${o.price}">Detail</button></li>`).join('')}</ul>` : '<p class="tiny muted">Belum ada order aktif. Pilih harga di ladder untuk memasang order.</p>'}</div>`;
  }
  function tape(s) {
    const t = window.MAPSLive ? MAPSLive.tape(s.code, 12).slice(0, 12) : [];
    return t.map(x => `<li><time>${x.time.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta' })}</time><b class="${x.side === 'Buy' ? 'up' : 'down'}">${fmt(x.price)}</b><span>${fmt(x.lot)}</span><em>${x.side === 'Buy' ? 'B' : 'S'}</em></li>`).join('') || '<li class="muted">Belum ada transaksi.</li>';
  }

  // ---------- dock and mobile preview (outside #app, refreshed after every render) ----------
  function dockEl() { let el = document.getElementById('ft-dock'); if (!el) { el = document.createElement('aside'); el.id = 'ft-dock'; el.setAttribute('aria-label', 'Fast Trade'); document.body.appendChild(el); } return el; }
  function mobileEl() { let el = document.getElementById('ft-mobile'); if (!el) { el = document.createElement('div'); el.id = 'ft-mobile'; document.body.appendChild(el); } return el; }
  function paintOuter() {
    const d = dockEl();
    document.body.classList.toggle('ft-dock-open', !!dockCode);
    document.body.classList.toggle('ft-dock-max', !!dockCode && dockMax);
    const railR = document.querySelector('.rail')?.getBoundingClientRect().right || 76, maxW = Math.max(320, innerWidth - railR - 360);
    settings.dockW = Math.min(maxW, Math.max(320, settings.dockW || 392));
    document.documentElement.style.setProperty('--ft-dock-w', (dockMax ? innerWidth - railR : settings.dockW) + 'px');
    if (dockCode) { const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 58, foot = document.querySelector('.market-footer')?.getBoundingClientRect().height || 34; d.style.top = top + 'px'; d.style.bottom = foot + 'px'; d.innerHTML = (dockMax ? '' : `<div class="ft-resize" data-ft-resize role="separator" aria-orientation="vertical" aria-label="Ubah lebar Fast Trade" aria-valuenow="${settings.dockW}" aria-valuemin="320" aria-valuemax="${maxW}" tabindex="0" title="Seret untuk ubah lebar · klik dua kali untuk lebar standar"></div>`) + panel(dockCode, 'dock', 'dock'); } else d.innerHTML = '';
    const m = mobileEl();
    m.innerHTML = mobileCode ? `<div class="ft-m-backdrop" data-ft-mobile-close></div><div class="ft-phone" role="dialog" aria-label="Pratinjau Fast Trade mobile"><div class="ft-phone-notch"></div>${panel(mobileCode, 'mobile', 'mobile')}</div><p class="ft-m-caption">Pratinjau mobile · data dan order sama dengan terminal</p>` : '';
  }
  function restoreScroll() {
    document.querySelectorAll('[data-ft-key]').forEach(el => {
      const k = get(el.dataset.ftKey), sc = el.querySelector('[data-ft-scroll]'); if (!sc) return;
      if (k.center) { const last = sc.querySelector('.ft-row.last'); if (last) sc.scrollTop = last.offsetTop - sc.clientHeight / 2 + last.offsetHeight; k.center = false; k.scroll = sc.scrollTop; }
      else if (k.scroll !== null) sc.scrollTop = k.scroll;
      goLastVisibility(el);
    });
  }
  function goLastVisibility(el) {
    const sc = el.querySelector('[data-ft-scroll]'), btn = el.querySelector('[data-ft-golast]'), last = sc?.querySelector('.ft-row.last'); if (!btn) return;
    const head = sc.querySelector('thead')?.offsetHeight || 0;
    btn.hidden = !!last && last.offsetTop >= sc.scrollTop + head && last.offsetTop + last.offsetHeight <= sc.scrollTop + sc.clientHeight;
  }
  const baseRender = window.render;
  window.render = function () { baseRender(); paintOuter(); icons(); restoreScroll(); };
  function refresh() { render(); }

  // ---------- live updates in place (ladder rows keep their price levels) ----------
  setInterval(() => {
    if (dragging) return;
    document.querySelectorAll('[data-ft-key]').forEach(el => {
      const k = get(el.dataset.ftKey), s = st(el.dataset.ftCode); if (!s || !k.loaded) return;
      if (el.contains(document.activeElement) && document.activeElement.matches('input')) return;
      const px = el.querySelector('[data-ft-live-px]'); if (px) { const before = px.textContent; px.innerHTML = `${fmt(s.price)} ${changeText(s)}`; if (before !== px.textContent) window.MAPSLive?.flash(px, MAPSLive.lastMove(s.code)?.dir || 0); }
      const body = el.querySelector('[data-ft-rows]'); if (body) body.innerHTML = rows(s, k);
      const tot = el.querySelector('[data-ft-totals]'); if (tot) tot.innerHTML = totals(s, k);
      const cap = el.querySelector('[data-ft-cap]'); if (cap) cap.innerHTML = capacity(s, k);
      const rt = el.querySelector('[data-ft-rt-list]'); if (rt) rt.innerHTML = tape(s);
      goLastVisibility(el);
    });
  }, 1400);

  // ---------- actions ----------
  const keyOf = t => t.closest('[data-ft-key]')?.dataset.ftKey;
  const ctx = t => { const key = keyOf(t); return key ? { key, k: get(key), code: t.closest('[data-ft-key]').dataset.ftCode } : null; };
  const later = (ms, fn) => setTimeout(fn, automated ? 30 : ms);
  function validLot(k) { const n = Number(String(k.lot).replace(/[^\d]/g, '')); return Number.isInteger(n) && n >= 1 ? n : 0; }
  function choose(c, side, price) {
    const { k, code } = c, s = st(code), lot = validLot(k);
    k.msg = null; k.err = null; k.sheet = null;
    if (disabled()) return;
    if (!lot) { k.err = 'lot'; k.sel = null; refresh(); document.getElementById('ft-lot-' + c.key)?.focus(); return; }
    k.lot = lot;
    if (side === 'Sell' && T().available(state, code) < 1) { k.sel = null; k.msg = { tone: 'err', text: `Anda tidak memiliki saham ${code} yang tersedia untuk dijual (tersedia 0 lot).` }; refresh(); return; }
    const error = T().validate(state, stocks, { code, side, price, lot, market:k.market });
    if (error) {
      const need = price * lot * 100 * (1 + T().fee('Buy'));
      k.sel = null; k.msg = { tone: 'err', text: side === 'Buy' && /buying power/i.test(error) ? `Batas transaksi tidak cukup: butuh ${rp(need)}, tersedia ${rp(Math.max(0, limit()))}.` : side === 'Sell' ? `Lot jual melebihi saham tersedia (${fmt(T().available(state, code))} lot).` : error };
      refresh(); return;
    }
    k.sel = { side, price, market:k.market };
    if (!settings.confirm) return send(c);
    refresh();
  }
  function send(c) {
    const { k, code } = c; if (!k.sel || disabled()) return;
    const { side, price, market } = k.sel, lot = validLot(k);
    k.busy = { kind: 'send' }; refresh();
    later(600, () => {
      const ord = createOrder({ code, side, price, lot, market, expiry: 'DAY', mode: k.mode, channel: 'Fast Trade' });
      persist(); k.busy = null; k.sel = null;
      k.msg = ord.status === 'Filled' ? { tone: 'ok', text: `Order sudah match: ${side === 'Buy' ? 'beli' : 'jual'} ${fmt(lot)} lot ${code} @${fmt(price)}.` } : { tone: 'ok', text: `Order berhasil dibuat: ${side === 'Buy' ? 'beli' : 'jual'} ${fmt(lot)} lot @${fmt(price)} · menunggu match.` };
      toast(k.msg.text); refresh();
    });
  }
  function withdraw(c, ids, label = 'Withdraw…') {
    const { k } = c; if (settings.offline) return;
    k.busy = { kind: 'withdraw', ids, label }; refresh();
    later(600, () => {
      let n = 0; ids.forEach(id => { const o = state.orders.find(x => x.id === id); if (o && isOpen(o)) { o.status = 'Withdrawn'; n++; } });
      persist(); k.busy = null;
      if (k.sheet && !myOrders(c.code).some(o => o.side === k.sheet.side && o.price === k.sheet.price)) k.sheet = null;
      k.msg = { tone: 'ok', text: n ? `${n} order di-withdraw. Sisa lot dibatalkan.` : 'Order sudah tidak aktif.' }; toast(k.msg.text); refresh();
    });
  }
  function amendSend(c) {
    const { k, code } = c, sh = k.sheet, o = state.orders.find(x => x.id === sh.id); if (!o) return;
    const price = Number(String(sh.price2).replace(/[^\d]/g, '')), lot = Number(String(sh.lot2).replace(/[^\d]/g, ''));
    const error = T().validate(state, stocks, { code, side: o.side, price, lot }, o.id);
    if (error) { sh.err = /buying power/i.test(error) ? 'Batas transaksi tidak cukup untuk perubahan ini.' : /filled lots/.test(error) ? 'Total lot tidak boleh kurang dari lot yang sudah match.' : /increment/.test(error) ? `Gunakan kelipatan harga Rp${T().tick(price)}.` : error; refresh(); return; }
    k.busy = { kind: 'amend', ids: [o.id], label: 'Mengubah…' }; refresh();
    later(600, () => {
      o.price = price; o.lot = lot; o.amended = true;
      if (T().executable(stocks, o)) T().fill(state, stocks, o);
      persist(); k.busy = null; k.sheet = null;
      k.msg = { tone: 'ok', text: o.status === 'Filled' ? `Order diubah dan sudah match @${fmt(price)}.` : `Order diubah: ${fmt(lot - o.filled)} lot @${fmt(price)}.` }; toast(k.msg.text); refresh();
    });
  }
  function openAmend(c, id, price) { const o = state.orders.find(x => x.id === id); if (!o) return; c.k.sheet = { mode: 'amend', id, side: o.side, price: o.price, price2: price ?? o.price, lot2: o.lot, err: null }; refresh(); }

  document.addEventListener('click', e => {
    const t = e.target, c = ctx(t);
    if (t.closest('[data-ft-mobile-close]')) { mobileCode = null; refresh(); return; }
    if (!c) return;
    const { k } = c, q = sel => t.closest(sel);
    let el;
    if ((el = q('[data-ft-act]'))) return choose(c, el.dataset.ftAct, Number(el.dataset.ftPrice));
    if ((el = q('[data-ft-marker]'))) { k.sel = null; k.sheet = { mode: 'list', side: el.dataset.ftMarker, price: Number(el.dataset.ftPrice) }; return refresh(); }
    if (q('[data-ft-send]')) return send(c);
    if (q('[data-ft-cancel]')) { k.sel = null; return refresh(); }
    if ((el = q('[data-ft-lot-step]'))) { k.lot = Math.max(1, validLot(k) + Number(el.dataset.ftLotStep)); k.err = null; return refresh(); }
    if ((el = q('[data-ft-mode]'))) { k.mode = el.dataset.ftMode; return refresh(); }
    if (q('[data-ft-settings]')) { k.settings = !k.settings; return refresh(); }
    if ((el = q('[data-ft-levels]'))) { settings.levels = Number(el.dataset.ftLevels); save(); inst.forEach(x => { x.center = true; }); return refresh(); }
    if (q('[data-ft-close]')) { dockCode = null; dockMax = false; return refresh(); }
    if (q('[data-ft-expand]')) { dockMax = !dockMax; k.center = true; return refresh(); }
    if (q('[data-ft-mobile]')) { mobileCode = c.code; k.settings = false; get('mobile').center = true; return refresh(); }
    if (q('[data-ft-golast]')) { k.anchor = null; k.center = true; return refresh(); }
    if (q('[data-ft-rt]')) { k.rt = !k.rt; return refresh(); }
    if (q('[data-ft-sheet-close]')) { k.sheet = null; return refresh(); }
    if (q('[data-ft-sheet-back]')) { k.sheet = { mode: 'list', side: k.sheet.side, price: k.sheet.price }; return refresh(); }
    if ((el = q('[data-ft-amend]'))) return openAmend(c, el.dataset.ftAmend);
    if ((el = q('[data-ft-amend-step]'))) { const p = Number(String(k.sheet.price2).replace(/[^\d]/g, '')) || st(c.code).price; k.sheet.price2 = T().stepPrice(p, Number(el.dataset.ftAmendStep)); k.sheet.err = null; return refresh(); }
    if (q('[data-ft-amend-send]')) return amendSend(c);
    if ((el = q('[data-ft-withdraw]'))) return withdraw(c, [el.dataset.ftWithdraw]);
    if ((el = q('[data-ft-withdraw-all]'))) {
      const side = el.dataset.ftWithdrawAll, list = myOrders(c.code).filter(o => o.side === side), lots = list.reduce((t, o) => t + o.lot - o.filled, 0);
      modal(`Withdraw semua order ${side === 'Buy' ? 'beli' : 'jual'}?`, `<p><b>${c.code}</b> · sisi <b>${side === 'Buy' ? 'Beli' : 'Jual'}</b> · <b>${list.length} order</b> · sisa ${fmt(lots)} lot akan dibatalkan. Lot yang sudah match tidak berubah.</p>`, btn('Batal', 'close', '') + `<button class="btn ${side === 'Buy' ? 'buy' : 'sell'}" data-ft-withdraw-confirm="${c.key}|${c.code}|${side}">Withdraw ${list.length} order</button>`);
      return;
    }
    if ((el = q('[data-ft-tab]'))) { k.tab = el.dataset.ftTab; return refresh(); }
    if ((el = q('[data-ft-ticket]'))) { mobileCode = null; window.MAPSPortfolio ? MAPSPortfolio.open(c.code, el.dataset.ftTicket) : selectStock(c.code, true); return; }
    if ((el = q('[data-ft-info]'))) { mobileCode = null; window.MAPSFundamentals?.openResearch(el.dataset.ftInfo); return; }
  });
  // Bulk withdraw confirmation lives in the global modal, outside the panel.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ft-withdraw-confirm]'); if (!b) return;
    const [key, code, side] = b.dataset.ftWithdrawConfirm.split('|'); closeModal();
    withdraw({ key, k: get(key), code }, myOrders(code).filter(o => o.side === side).map(o => o.id), 'Withdraw…');
  });
  document.addEventListener('input', e => {
    const c = ctx(e.target); if (!c) return;
    if (e.target.matches('[data-ft-lot]')) { c.k.lot = e.target.value.replace(/[^\d]/g, ''); c.k.err = null; if (e.target.value !== c.k.lot) e.target.value = c.k.lot; const cap = e.target.closest('[data-ft-key]').querySelector('[data-ft-cap]'); if (cap) cap.innerHTML = capacity(st(c.code), c.k); }
    if (e.target.id === 'ft-amend-price') { c.k.sheet.price2 = e.target.value.replace(/[^\d]/g, ''); c.k.sheet.err = null; }
    if (e.target.id === 'ft-amend-lot') { c.k.sheet.lot2 = e.target.value.replace(/[^\d]/g, ''); c.k.sheet.err = null; }
    if (c.k.sheet?.mode === 'amend' && /^ft-amend-/.test(e.target.id)) { const o = state.orders.find(x => x.id === c.k.sheet.id), est = e.target.closest('[data-ft-key]').querySelector('[data-ft-amend-est]'), rem = Math.max(0, Number(c.k.sheet.lot2) - (o?.filled || 0)); if (est) est.innerHTML = `Sisa setelah diubah: <b>${fmt(rem)} lot</b> · Est. ${rp(Number(c.k.sheet.price2) * rem * 100)}`; }
  });
  document.addEventListener('change', e => {
    const c = ctx(e.target);
    if(c&&e.target.matches('[data-ft-market]')){c.k.market=e.target.value;c.k.sel=null;refresh();return}
    const s = e.target.closest('[data-ft-setting]'); if (!s) return;
    settings[s.dataset.ftSetting] = s.checked; save(); refresh();
  });
  document.addEventListener('keydown', e => {
    const c = ctx(e.target); if (!c) return;
    if (e.key === 'Enter' && e.target.matches('[data-ft-lot]')) { e.preventDefault(); c.k.lot = validLot(c.k) || ''; refresh(); }
    if (e.key === 'Escape') { if (c.k.sel || c.k.sheet || c.k.settings) { c.k.sel = null; c.k.sheet = null; c.k.settings = false; refresh(); e.stopPropagation(); } else if (c.key === 'mobile') { mobileCode = null; refresh(); } else if (c.key === 'dock' && dockMax) { dockMax = false; refresh(); } }
  }, true);
  document.addEventListener('scroll', e => { const sc = e.target.closest?.('[data-ft-scroll]'); if (!sc) return; const el = sc.closest('[data-ft-key]'); get(el.dataset.ftKey).scroll = sc.scrollTop; goLastVisibility(el); }, true);

  // Drag a marker to another price (desktop shortcut for amend).
  document.addEventListener('dragstart', e => { const m = e.target.closest?.('[data-ft-marker]'); if (!m) return; dragging = { side: m.dataset.ftMarker, price: Number(m.dataset.ftPrice), key: keyOf(m) }; e.dataTransfer.setData('text/plain', m.dataset.ftMarker + ':' + m.dataset.ftPrice); e.dataTransfer.effectAllowed = 'move'; });
  document.addEventListener('dragover', e => { const r = e.target.closest?.('[data-ft-row]'); if (!dragging || !r || keyOf(r) !== dragging.key) return; e.preventDefault(); document.querySelectorAll('.ft-row.drop').forEach(x => x.classList.remove('drop')); r.classList.add('drop'); });
  document.addEventListener('drop', e => {
    const r = e.target.closest?.('[data-ft-row]'); if (!dragging || !r) return; e.preventDefault();
    const c = ctx(r), price = Number(r.dataset.ftRow), d = dragging; dragging = null;
    const o = myOrders(c.code).find(x => x.side === d.side && x.price === d.price);
    if (o && price !== o.price) openAmend(c, o.id, price);
  });
  document.addEventListener('dragend', () => { dragging = null; document.querySelectorAll('.ft-row.drop').forEach(x => x.classList.remove('drop')); });

  // Resize the dock from its left edge (pointer or arrow keys); double-click restores the default width.
  const railRight = () => document.querySelector('.rail')?.getBoundingClientRect().right || 76;
  const setWidth = w => { settings.dockW = Math.round(Math.min(Math.max(320, innerWidth - railRight() - 360), Math.max(320, w))); document.documentElement.style.setProperty('--ft-dock-w', settings.dockW + 'px'); };
  document.addEventListener('pointerdown', e => { const h = e.target.closest?.('[data-ft-resize]'); if (!h) return; e.preventDefault(); resizing = { id: e.pointerId, w: settings.dockW }; h.setPointerCapture(e.pointerId); document.body.classList.add('ft-resizing'); });
  document.addEventListener('pointermove', e => { if (resizing) setWidth(innerWidth - e.clientX); });
  document.addEventListener('pointerup', () => { if (!resizing) return; const moved = settings.dockW !== resizing.w; resizing = null; document.body.classList.remove('ft-resizing'); if (moved) { save(); refresh(); } });
  document.addEventListener('dblclick', e => { if (!e.target.closest?.('[data-ft-resize]')) return; setWidth(defaults.dockW); save(); refresh(); });
  document.addEventListener('keydown', e => { const h = e.target.closest?.('[data-ft-resize]'); if (!h || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); setWidth(settings.dockW + (e.key === 'ArrowLeft' ? 24 : -24)); save(); refresh(); document.querySelector('[data-ft-resize]')?.focus(); });
  addEventListener('resize', () => { if (dockCode) paintOuter(); });

  // Swipe an order left in the sheet to reveal a quick Withdraw (mobile shortcut).
  let swipe = null;
  document.addEventListener('pointerdown', e => { const li = e.target.closest?.('[data-ft-swipe]'); if (!li || e.target.closest('button')) return; swipe = { li, x: e.clientX }; });
  document.addEventListener('pointermove', e => { if (!swipe) return; const dx = Math.min(0, Math.max(-96, e.clientX - swipe.x)); swipe.li.querySelector('.ft-order-main').style.transform = `translateX(${dx}px)`; swipe.dx = dx; });
  document.addEventListener('pointerup', () => { if (!swipe) return; const open = (swipe.dx || 0) < -48; swipe.li.classList.toggle('swiped', open); swipe.li.querySelector('.ft-order-main').style.transform = ''; swipe = null; });

  // ---------- entry points ----------
  function open(code) { if (!st(code)) return; dockCode = code; const k = get('dock'); if (k.code !== code) k.center = true; refresh(); setTimeout(() => document.getElementById('ft-lot-dock')?.focus(), 30); }
  actions['fast-trade'] = () => dockCode ? (dockCode = null, refresh()) : open(state.stock || stocks[0].code);
  window.MAPSWidgets?.register([{ id: 'fast-trade', name: 'Fast Trade', category: 'Trading', icon: 'zap', description: 'Set the lot once, then buy or sell straight from the price ladder.', w: 4, h: 13, minW: 3, minH: 9, render: w => panel(w.code, 'w-' + w.id, 'widget') }]);
  window.MAPSFastTrade = { open, close: () => { dockCode = null; mobileCode = null; refresh(); }, mobile: code => { mobileCode = code; refresh(); }, panel, settings: () => ({ ...settings }) };
})();
