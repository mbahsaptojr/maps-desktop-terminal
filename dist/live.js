'use strict';
/*
 * Live market simulation. Prices move by exchange ticks every second and the screen
 * updates in place: changed numbers flash (up = red, down = blue, following the app's
 * colour convention), new trades are inserted in place, orderbooks re-draw their depth.
 *
 * Nothing here is a real feed. The simulation:
 *  - can be paused from the topbar pill (remembered in this browser),
 *  - is off under automated browsers (navigator.webdriver) so tests stay deterministic,
 *  - keeps updating numbers but skips animation when the user prefers reduced motion,
 *  - never patches a region that holds keyboard focus, an open modal edit, or a drag.
 */
(() => {
  const KEY = 'maps-live-sim';
  const automated = !!navigator.webdriver;
  let enabled = !automated;
  try { if (localStorage.getItem(KEY) === 'off') enabled = false; } catch { /* default on */ }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let tickCount = 0;
  const lastMove = new Map(); // code -> { dir, at }
  const drifts = new Map();   // key -> cumulative % drift for non-stock quotes (IHSG, global)
  const tapes = new Map();    // code -> { trades: [], wanted: timestamp }
  let tradeSeq = 0;

  // ---------- price engine ----------
  function limits(s) { return { lo: Math.max(1, Math.ceil(s.prev * 0.93)), hi: Math.floor(s.prev * 1.07) }; }
  function moveOne(s) {
    // Mean-revert gently towards the snapshot so prices wander but do not run away.
    const anchor = s.livePivot ?? (s.livePivot = s.price);
    const pull = (anchor - s.price) / anchor;
    const dir = Math.random() < 0.5 + pull * 6 ? 1 : -1;
    const steps = Math.random() < 0.8 ? 1 : 2;
    let p = s.price;
    for (let i = 0; i < steps; i++) p = MAPSDemoTrading.stepPrice(p, dir);
    const { lo, hi } = limits(s);
    p = Math.min(hi, Math.max(lo, p));
    if (p === s.price) return null;
    s.price = p; s.high = Math.max(s.high ?? p, p); s.low = Math.min(s.low ?? p, p);
    lastMove.set(s.code, { dir, at: Date.now() });
    return dir;
  }
  // With ~900 stocks, purely random ticks would rarely touch what is on screen.
  // Prefer codes visible right now, then the most traded names, then anything.
  let visibleCodes = [], visibleAt = 0;
  function pickStock() {
    const now = Date.now();
    if (now - visibleAt > 1000) {
      visibleAt = now;
      visibleCodes = [...new Set([...document.querySelectorAll('[data-hub-row],[data-wl-row],[data-open-stock],[data-stock],[data-hub-stock],[data-live-px]')].map(e => e.dataset.hubRow || e.dataset.wlRow || e.dataset.openStock || e.dataset.stock || e.dataset.hubStock || e.dataset.livePx).filter(Boolean))];
    }
    const r = Math.random();
    if (r < 0.7 && visibleCodes.length) { const c = visibleCodes[Math.floor(Math.random() * visibleCodes.length)]; const s = stocks.find(x => x.code === c); if (s) return s; }
    const liquid = window.MAPSHub?.active?.(120);
    if (r < 0.9 && liquid?.length) return liquid[Math.floor(Math.random() * liquid.length)];
    return stocks[Math.floor(Math.random() * stocks.length)];
  }
  function pushTrade(code, price, side, lot) {
    const t = { id: ++tradeSeq, time: new Date(), code, price, side, lot, value: price * lot * 100 };
    const entry = tapes.get(code); if (entry) { entry.trades.unshift(t); entry.trades.length = Math.min(entry.trades.length, 40); }
    return t;
  }
  function tick() {
    if (!enabled || document.hidden) return;
    drifts.forEach((value,key)=>drifts.set(key,Math.max(-3,Math.min(3,value+(Math.random()-0.5)*0.06))));
    if(sessionInfo().tone!=="open" || !window.MAPSHub?.isTradingDay(new Date()))return;
    tickCount++;
    const changed = [];
    const n = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      const s = pickStock();
      const dir = moveOne(s);
      if (dir) changed.push(s.code);
    }
    // Stocks someone is watching in a widget tick more often so their panels feel alive.
    const now = Date.now();
    tapes.forEach((entry, code) => {
      if (now - entry.wanted > 15000) return;
      const s = stocks.find(x => x.code === code); if (!s) return;
      if (Math.random() < 0.45) { const dir = moveOne(s); if (dir && !changed.includes(code)) changed.push(code); }
    });
    paint(changed);
  }

  // ---------- painting ----------
  const num = t => { const m = String(t).replace(/[,\s]/g, '').match(/[-+−]?\d+(\.\d+)?/); return m ? Number(m[0].replace('−', '-')) : null; };
  function flash(el, dir) {
    if (reduce.matches || !el) return;
    el.classList.remove('live-up', 'live-down', 'live-flat');
    void el.offsetWidth; // restart the animation
    el.classList.add(dir > 0 ? 'live-up' : dir < 0 ? 'live-down' : 'live-flat');
  }
  const busy = el => !el || el.contains(document.activeElement) && document.activeElement !== document.body || !!document.querySelector('.wm-dragging');
  // Replace a region's HTML and flash every leaf whose text changed (compared by position).
  function patch(el, html) {
    if (busy(el)) return false;
    const sel = 'td, dd, strong, b, .wl-px small, .hub-num small';
    // Key each leaf by its row's stock code (when rows carry one) so a re-sorted table only
    // flashes the numbers that actually changed, not every cell that moved position.
    const keyOf = (x, i) => { const row = x.closest('[data-hub-row]'); if (!row || !el.contains(row)) return 'i' + i; const cells = [...row.querySelectorAll(sel)]; return row.dataset.hubRow + ':' + cells.indexOf(x); };
    const before = new Map([...el.querySelectorAll(sel)].map((x, i) => [keyOf(x, i), x.textContent]));
    const scrolls = [...el.querySelectorAll('[data-keep-scroll]')].map(node=>[node.dataset.keepScroll,node.scrollLeft,node.scrollTop]);
    el.innerHTML = html;
    scrolls.forEach(([key,left,top])=>{const node=[...el.querySelectorAll('[data-keep-scroll]')].find(node=>node.dataset.keepScroll===key);if(node){node.scrollLeft=left;node.scrollTop=top}});
    [...el.querySelectorAll(sel)].forEach((x, i) => {
      if (x.querySelector(sel)) return;
      const k = keyOf(x, i); if (!before.has(k)) return;
      const old = before.get(k); if (old === x.textContent) return;
      const a = num(old), b = num(x.textContent);
      flash(x, a !== null && b !== null ? Math.sign(b - a) : 0);
    });
    return true;
  }
  // Book levels occupy fixed slots. Update text and price-action attributes
  // in those slots without replacing the table or triggering quote flashes.
  function syncBook(host, html) {
    const active = document.activeElement;
    if (!host || document.querySelector('.wm-dragging') ||
        (host.contains(active) && active.matches('button, input, select, textarea, a'))) return;
    const range = document.createRange();
    range.selectNodeContents(host);
    syncBookChildren(host, range.createContextualFragment(html));
  }

  function syncBookChildren(host, incoming) {
    const current = [...host.childNodes];
    const next = [...incoming.childNodes];
    next.forEach((node, i) => {
      const old = current[i];
      if (!old) {
        host.append(node);
      } else if (old.nodeName !== node.nodeName) {
        old.replaceWith(node);
      } else if (old.nodeType === Node.TEXT_NODE) {
        if (old.data !== node.data) old.data = node.data;
      } else if (old.nodeType === Node.ELEMENT_NODE) {
        for (const name of old.getAttributeNames()) {
          if (!node.hasAttribute(name)) old.removeAttribute(name);
        }
        for (const { name, value } of node.attributes) {
          if (old.getAttribute(name) !== value) old.setAttribute(name, value);
        }
        syncBookChildren(old, node);
      }
    });
    current.slice(next.length).forEach(node => node.remove());
  }

  // Tape entries are immutable. Reuse their nodes while inserting new trades
  // and dropping the oldest entries outside each view's history window.
  function syncTape(host, html, boundary) {
    if (!host || document.querySelector('.wm-dragging')) return;
    const range = document.createRange();
    range.selectNodeContents(host);
    const next = [...range.createContextualFragment(html).children];
    const current = [...host.children];
    if (current.length === next.length && current.every((row, i) => row.dataset.tradeId === next[i].dataset.tradeId)) return;

    const existing = new Map(current.map(row => [row.dataset.tradeId, row]));
    const wanted = new Set(next.map(row => row.dataset.tradeId));
    let scroller = host.parentElement;
    while (scroller && scroller !== boundary && scroller.id !== 'workspace' &&
      (!/auto|scroll/.test(getComputedStyle(scroller).overflowY) || scroller.scrollHeight <= scroller.clientHeight)) {
      scroller = scroller.parentElement;
    }
    if (scroller === boundary || scroller?.id === 'workspace') scroller = null;
    const anchor = scroller?.scrollTop > 0 ? current.find(row =>
      wanted.has(row.dataset.tradeId) && row.getBoundingClientRect().bottom > scroller.getBoundingClientRect().top
    ) : null;
    const anchorTop = anchor?.getBoundingClientRect().top;

    let cursor = host.firstElementChild;
    for (const row of next) {
      const node = existing.get(row.dataset.tradeId) || row;
      if (node === cursor) cursor = cursor.nextElementSibling;
      else host.insertBefore(node, cursor);
    }
    while (cursor) {
      const stale = cursor;
      cursor = cursor.nextElementSibling;
      stale.remove();
    }
    if (anchor) scroller.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
  }

  // Re-render the current page offscreen and patch only the listed regions, pairwise.
  function patchFrom(selectors) {
    if (document.querySelector('#overlay .modal, .hub-menu')) return;
    const tmp = document.createElement('div');
    try { tmp.innerHTML = page(); } catch { return; }
    selectors.forEach(sel => {
      const olds = [...document.querySelectorAll('#workspace ' + sel)], news = [...tmp.querySelectorAll(sel)];
      if (olds.length !== news.length) return;
      olds.forEach((o, i) => patch(o, news[i].innerHTML));
    });
    icons(); window.MAPSHub?.fillCharts();
  }
  function paintQuotes(changed) {
    changed.forEach(code => {
      const s = stocks.find(x => x.code === code), mv = lastMove.get(code)?.dir || 0;
      // Footer ticker
      document.querySelectorAll(`.trending-stock[data-open-stock="${code}"]`).forEach(b => {
        const spans = b.querySelectorAll(':scope > span');
        if (spans[0]) { spans[0].textContent = fmt(s.price); flash(spans[0], mv); }
        if (spans[1]) spans[1].outerHTML = changeText(s);
      });
      // Watchlist rows
      document.querySelectorAll(`.wl-row[data-wl-row="${code}"] .wl-px`).forEach(px => {
        const chg = s.price - s.prev;
        px.innerHTML = `<b>${fmt(s.price)}</b><small class="${MAPSHub.tone(chg)}">${MAPSHub.signed(chg, 0)} (${MAPSHub.signedPct(pct(s))})</small>`;
        flash(px.querySelector('b'), mv);
      });
      // Any element that opted in with data attributes
      document.querySelectorAll(`[data-live-px="${code}"]`).forEach(el => { el.textContent = fmt(s.price); flash(el, mv); });
      document.querySelectorAll(`[data-live-chg="${code}"]`).forEach(el => { el.className = MAPSHub.tone(pct(s)); el.textContent = MAPSHub.signedPct(pct(s)); });
    });
  }
  function paint(changed) {
    paintQuotes(changed);
    window.MAPSPortfolio?.refreshMarketData();
    window.MAPSStockDetail?.refreshMarketData();
    if (state.page === 'broker') window.MAPSBroker?.refreshMarketData(changed);
    if (state.page === 'trading') window.MAPSWidgets?.liveRefresh?.(changed);
    refreshBookQueue();
    if (state.page === 'markets' && tickCount % 2 === 0) patchFrom(['.mk-ihsg .mk-body', '.mk-discover .mk-body', '.mk-global .mk-body', '.mk-overview .mk-body']);
    if (state.page === 'trading' && tickCount % 2 === 0 && document.querySelector('.hub-widget')) {
      // Market panels placed as workspace widgets
      const tmp = document.createElement('div');
      ['ihsg', 'discover', 'global', 'overview'].forEach(id => {
        const el = document.querySelector(`.wm-widget .mk-${id} .mk-body`); if (!el || !window.MAPSMarkets?.panel) return;
        tmp.innerHTML = MAPSMarkets.panel(id); const nb = tmp.querySelector('.mk-body'); if (nb) patch(el, nb.innerHTML);
      });
      icons(); window.MAPSHub?.fillCharts();
    }
    if (state.page === 'portfolio' && state.portfolioTab === 'My Portfolio' && tickCount % 3 === 0) patchFrom(['.ma-consolidated', '.ma-asset-metrics', '.ma-holdings .table-wrap']);
    const badge = document.getElementById('live-badge-count'); if (badge) badge.textContent = tickCount;
  }

  // ---------- topbar pill ----------
  function badge() {
    if (automated) return '';
    return `<button class="live-pill ${enabled ? 'on' : ''}" data-live-toggle aria-pressed="${enabled}" title="${enabled ? 'Simulated prices are moving. Click to pause.' : 'Simulation paused. Click to resume.'}"><span class="live-dot" aria-hidden="true"></span>${enabled ? 'LIVE · SIMULATED' : 'PAUSED'}</button>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-live-toggle]')) return;
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* session only */ }
    document.querySelectorAll('[data-live-toggle]').forEach(b => { b.outerHTML = badge(); });
    toast(enabled ? 'Live simulation resumed.' : 'Live simulation paused. Prices stay where they are.');
  });

  window.MAPSLive = {
    on: () => enabled,
    badge,
    patch,
    syncTape,
    onTape: fn => tapeListeners.add(fn),
    syncBook,
    flash,
    drift: key => { if (!drifts.has(key)) drifts.set(key, 0); return drifts.get(key); },
    lastMove: code => lastMove.get(code),
    tape(code, min = 18) {
      const s = stocks.find(x => x.code === code); if (!s) return [];
      let entry = tapes.get(code);
      if (!entry) {
        entry = { trades: [], wanted: Date.now() }; tapes.set(code, entry);
        const t0 = Date.now();
        for (let i = 0; i < min; i++) { const t = pushTrade(code, MAPSDemoTrading.stepPrice(s.price, Math.random() > 0.5 ? 1 : -1), Math.random() > 0.48 ? 'Buy' : 'Sell', Math.max(1, Math.round(Math.random() ** 3 * 3000))); t.time = new Date(t0 - (i + 1) * 2300); t.seed = true; }
        entry.trades.reverse(); entry.trades.sort((a, b) => b.time - a.time);
      }
      entry.wanted = Date.now();
      return entry.trades;
    },
    lot(code, i, base) { // orderbook queue sizes breathe around their base
      if (!enabled) return base;
      const w = Math.sin(tickCount * 0.9 + i * 1.7 + code.charCodeAt(0)) * 0.18 + (Math.random() - 0.5) * 0.12;
      return Math.max(1, Math.round(base * (1 + w)));
    }
  };
  setInterval(tick, 1000);

  // ---------- stock tapes: dense terminal flow ----------
  // Every 100–200 ms each watched stock receives a batch of 0–N prints (newest on top). Some prints repeat
  // the previous one's price with a different volume (a split fill). Views only sync their tape bodies:
  // rows snap into place, nothing animates. Quiet ticks leave the screen untouched.
  const tapeListeners = new Set();
  function tapeBatch() {
    const x = Math.random();
    return x < 0.3 ? 0 : x < 0.7 ? 1 : x < 0.88 ? 2 : x < 0.97 ? 3 : 4 + Math.floor(Math.random() * 3);
  }
  function tapeTick() {
    if (!enabled || document.hidden || sessionInfo().tone !== 'open' || !window.MAPSHub?.isTradingDay(new Date())) return;
    const now = Date.now(), touched = [];
    tapes.forEach((entry, code) => {
      if (now - entry.wanted > 15000) return;
      const s = stocks.find(x => x.code === code); if (!s) return;
      const n = tapeBatch(); if (!n) return;
      let last = null;
      for (let i = 0; i < n; i++) {
        const split = last && Math.random() < 0.35;
        const price = split ? last.price : Math.random() < 0.7 ? s.price : MAPSDemoTrading.stepPrice(s.price, Math.random() < 0.5 ? 1 : -1);
        const side = split ? last.side : Math.random() > 0.48 ? 'Buy' : 'Sell';
        last = pushTrade(code, price, side, Math.max(1, Math.round(Math.random() ** 3 * (split ? 600 : 3000))));
      }
      touched.push(code);
    });
    if (!touched.length) return;
    for (const view of [window.MAPSStockDetail, window.MAPSPortfolio, window.MAPSFastTrade]) view?.refreshTapes?.();
    window.MAPSWidgets?.refreshRunningTapes?.();
    tapeListeners.forEach(fn => { try { fn(touched); } catch (error) { console.error(error); } });
  }
  (function loop() { try { tapeTick(); } catch (error) { console.error(error); } setTimeout(loop, 100 + Math.random() * 100); })();
  if (enabled) render();
})();
