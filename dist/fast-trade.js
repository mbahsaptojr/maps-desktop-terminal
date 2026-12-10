'use strict';
/*
 * Fast Order: set the lot once, then buy or sell straight from a price ladder.
 * One component, three placements:
 *   - dock    : right-hand panel beside the workspace (topbar ⚡ or a stock's menu)
 *   - widget  : "Fast Order" in the workspace widget library
 *   - mobile  : a phone-frame preview of the same flow (from the panel header)
 * Orders go to the app's simulated account (state.orders via createOrder/persist), so they
 * also appear in Order List and Portfolio. Nothing is sent to a broker.
 *
 * Ladder columns: Buy · Bid lot · Price · Offer lot · Sell. Price levels stay where they
 * are while prices tick; "Ke Last Price" re-centres. Own orders are markers on their level
 * (total remaining lot, order count). Click a marker for details, amend or withdraw;
 * on desktop a marker can also be dragged to a new price.
 */
(() => {
  const KEY = 'maps-fast-trade-v1', automated = !!navigator.webdriver;
  const defaults = { confirm: true, levels: 15, offline: false, halt: false, dockW: 760, orderDockW: 1040 };
  let settings = { ...defaults };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* defaults */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* session only */ } };
  const inst = new Map(); // key -> per-panel UI state
  let sharedMarketTab='Orderbook',sharedMarketVisible=true,activityExpanded,activityTab="portfolio",activityHeight;
  let dockMode = 'fast', dockSide = 'Buy', dockPrice, pickedOrderId, orderKeep = true;
  let dockCode = null, mobileCode = null, dragging = null, dockMax = false, resizing = null;
  const T = () => MAPSDemoTrading;
  const isOpen = o => ['Open', 'Partial'].includes(o.status);
  const st = code => stocks.find(s => s.code === code);
  const rp = v => 'Rp' + fmt(Math.round(v));
  const get = key => { if (!inst.has(key)) inst.set(key, { lot: '', mode: 'Reguler', market:'Regular', sel: null, anchor: null, sheet: null, busy: null, msg: null, err: null, settings: false, rt: false, scroll: null, center: true, loaded: automated, tab: 'Fast', sizing: 'lot' }); return inst.get(key); };
  const myOrders = code => state.orders.filter(o => o.code === code && isOpen(o));
  const limit = () => state.cash - T().reserved(state);

  // ---------- market depth (deterministic demo volumes that breathe with the live simulation) ----------
  function depth(s, p, i) {
    const base = 40 + (MAPSHub.hash(s.code + ':' + p) % 4200);
    return window.MAPSLive ? MAPSLive.lot(s.code, p, base) : base;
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
    if (settings.offline) return `<div class="ft-banner err" role="alert">${icon('wifi-off')}<div><strong>Disconnected</strong><span>Reconnecting… Order submission, amendments, and withdrawals resume when connected.</span></div></div>`;
    if (settings.halt) return `<div class="ft-banner warn" role="status">${icon('octagon-pause')}<div><strong>${s.code} · Orders unavailable</strong><span>Buy and Sell are unavailable while trading is halted.</span></div></div>`;
    return '';
  }
  const disabled = () => settings.offline || settings.halt;
  function capacity(s, k) {
    const p = k.sel?.price || s.price, maxBuy = Math.max(0, Math.floor(limit() / (p * 100 * (1 + T().fee('Buy'))))), maxSell = Math.max(0, T().available(state, s.code));
    return `<div class="ft-cap"><div><small>Cash</small><strong>${rp(state.cash)}</strong></div><div><small>Buying power</small><strong>${rp(Math.max(0, limit()))}</strong><em>Max ${fmt(maxBuy)} lot @${fmt(p)}</em></div><div><small>Max Sell</small><strong>${fmt(maxSell)} lot</strong><em>Available lots</em></div></div>`;
  }
  function marker(side, price, orders, k) {
    const rem = orders.reduce((t, o) => t + o.lot - o.filled, 0), partial = orders.some(o => o.filled > 0), busy = k.busy && orders.some(o => k.busy.ids?.includes(o.id));
    return `<button class="ft-marker ${side.toLowerCase()} ${partial ? 'partial' : ''} ${busy ? 'busy' : ''}" data-ft-marker="${side}" data-ft-price="${price}" draggable="${!disabled()}" title="${side} orders: ${orders.length} · ${fmt(rem)} lots remaining${partial ? ' · Partially filled' : ''} · View details${disabled() ? '' : ' or drag to change price'}">${busy ? '<i class="ft-spin"></i>' : ''}${fmt(rem)}${orders.length > 1 ? `<sup>×${orders.length}</sup>` : ''}</button>`;
  }
  function confirmRow(s, k) {
    const { side, price } = k.sel, lot = Number(k.lot), gross = price * lot * 100, est = gross * (side === 'Buy' ? 1 + T().fee('Buy') : 1 - T().fee('Sell'));
    const sending = k.busy?.kind === 'send';
    return `<tr class="ft-confirm ${side.toLowerCase()}"><td colspan="7"><div><span class="ft-confirm-text"><b>${side} ${fmt(lot)} lot</b> · ${orderMarketLabel(k.sel.market)} · ${rp(price)} · <span>${side === 'Buy' ? 'Estimated cost' : 'Estimated proceeds'}</span> ${rp(est)}</span>${sending?'':`<label class="ft-skip-confirm"><input type="checkbox" data-ft-skip-next ${k.skipNext?'checked':''}>Skip confirmation for future Fast Orders</label>`}<span class="ft-confirm-actions">${sending ? `<span class="ft-sending"><i class="ft-spin"></i>Submitting…</span>` : `<button class="btn small" data-ft-cancel>Cancel</button><button class="btn small ${side.toLowerCase()}" data-ft-send>${submitOrderLabel(side)}</button>`}</span></div></td></tr>`;
  }
  function rows(s, k) {
    const mine = myOrders(s.code), bestAsk = T().stepPrice(s.price, 1);
    const done = new Map();
    for (const trade of window.MAPSLive?.tape(s.code, 100)||[]) {
      const sides=done.get(trade.price)||{Buy:0,Sell:0};
      sides[trade.side]+=trade.lot;
      done.set(trade.price,sides);
    }
    const doneCell=(p,side)=>{
      const lots=done.get(p)?.[side];
      return `<td class="ft-done ${p>s.price?'above':p<s.price?'below':''}">${lots?fmt(lots):'—'}</td>`;
    };
    return levels(s, k).map((p, i) => {
      const buys = mine.filter(o => o.side === 'Buy' && o.price === p), sells = mine.filter(o => o.side === 'Sell' && o.price === p);
      const bid = p <= s.price ? depth(s, p, i) : null, ask = p >= bestAsk ? depth(s, p, i) : null;
      const last = p === s.price, sel = k.sel?.price === p, tone = bookPriceTone(s,p);
      const act = (side, mini) => `<button class="ft-act ${mini ? 'mini' : ''}" data-ft-act="${side}" data-ft-price="${p}" ${disabled() ? 'disabled' : ''} aria-label="${side} at ${fmt(p)}" title="${mini ? 'Add an order at this price' : ''}">${mini ? '+' : side === 'Buy' ? 'B' : 'S'}</button>`;
      const cell = (side, orders) => orders.length ? `<span class="ft-cell">${side === 'Sell' ? act(side, true) : ''}${marker(side, p, orders, k)}${side === 'Buy' ? act(side, true) : ''}</span>` : act(side);
      const row = `<tr class="ft-row ${last ? 'last' : ''} ${sel ? 'sel ' + k.sel.side.toLowerCase() : ''}" data-ft-row="${p}"><td class="ft-buy">${cell('Buy', buys)}</td>${doneCell(p,'Buy')}<td class="ft-bid">${bid === null ? '' : bookLot(s,p,bid,'Buy',bid/45,k.market||'Regular')}</td><td class="ft-price ${tone}">${last ? '<i class="ft-last" aria-label="Last price">▸</i>' : ''}${fmt(p)}</td><td class="ft-ask">${ask === null ? '' : bookLot(s,p,ask,'Sell',ask/45,k.market||'Regular')}</td>${doneCell(p,'Sell')}<td class="ft-sell">${cell('Sell', sells)}</td></tr>`;
      return row + (sel ? confirmRow(s, k) : '');
    }).join('');
  }
  function totals(s, k) {
    const mine = myOrders(s.code), sum = side => mine.filter(o => o.side === side).reduce((t, o) => t + o.lot - o.filled, 0);
    const lv = levels(s, k), bestAsk = T().stepPrice(s.price, 1);
    const bid = lv.reduce((t, p, i) => t + (p <= s.price ? depth(s, p, i) : 0), 0), ask = lv.reduce((t, p, i) => t + (p >= bestAsk ? depth(s, p, i) : 0), 0);
    return `<tr><td class="ft-buy"><b>${fmt(sum('Buy'))}</b></td><td></td><td class="ft-bid">${fmt(bid)}</td><td class="ft-price">Total</td><td class="ft-ask">${fmt(ask)}</td><td></td><td class="ft-sell"><b>${fmt(sum('Sell'))}</b></td></tr>`;
  }
  function sheet(s, k) {
    const sh = k.sheet; if (!sh) return '';
    const list = myOrders(s.code).filter(o => o.side === sh.side && o.price === sh.price);
    if (sh.mode === 'amend') {
      const o = state.orders.find(x => x.id === sh.id); if (!o) return '';
      const busy = k.busy?.kind === 'amend';
      return `<div class="ft-sheet" role="dialog" aria-label="Amend order"><div class="ft-sheet-head"><strong>Amend ${o.side.toLowerCase()} order · ${o.code}</strong><button class="icon-btn small" data-ft-sheet-close aria-label="Close">${icon('x')}</button></div>
        <div class="ft-sheet-body"><div class="ft-field"><label for="ft-amend-price">Price</label><div class="ft-stepper"><button data-ft-amend-step="-1" aria-label="Decrease price">−</button><input id="ft-amend-price" inputmode="numeric" value="${sh.price2}"><button data-ft-amend-step="1" aria-label="Increase price">+</button></div></div>
        <div class="ft-field"><label for="ft-amend-lot">Quantity (lots)</label><small>Filled: ${fmt(o.filled)}</small><input id="ft-amend-lot" inputmode="numeric" value="${sh.lot2}"></div>
        <p class="tiny muted" data-ft-amend-est>Remaining after amendment: <b>${fmt(Math.max(0, Number(sh.lot2) - o.filled))} lot</b> · Estimated value ${rp(Number(sh.price2) * Math.max(0, Number(sh.lot2) - o.filled) * 100)}</p>${sh.err ? `<p class="ft-err" role="alert">${esc(sh.err)}</p>` : ''}</div>
        <div class="ft-sheet-foot"><button class="btn small" data-ft-sheet-back>Back</button><button class="btn small primary" data-ft-amend-send ${busy || disabled() ? 'disabled' : ''}>${busy ? '<i class="ft-spin"></i>Submitting…' : 'Submit amendment'}</button></div></div>`;
    }
    if (!list.length) return '';
    return `<div class="ft-sheet" role="dialog" aria-label="Orders at ${fmt(sh.price)}"><div class="ft-sheet-head"><strong>${sh.side} orders (${list.length}) · ${fmt(sh.price)}</strong><button class="icon-btn small" data-ft-sheet-close aria-label="Close">${icon('x')}</button></div>
      <ul class="ft-orders">${list.map(o => { const busy = k.busy?.ids?.includes(o.id); return `<li class="ft-order" data-ft-swipe="${o.id}"><div class="ft-order-main"><div><span class="ft-side ${o.side.toLowerCase()}">${o.side}</span><b>${fmt(o.price)}</b><small>${esc(o.id)} · ${esc(o.time)}</small></div><dl><div><dt>Quantity (lots)</dt><dd>${fmt(o.lot)}</dd></div><div><dt>Filled quantity</dt><dd>${fmt(o.filled)}</dd></div><div><dt>Remaining quantity</dt><dd>${fmt(o.lot - o.filled)}</dd></div><div><dt>Status</dt><dd>${busy ? '<i class="ft-spin"></i>' + esc(k.busy.label) : o.status === 'Partial' ? 'Partially filled' : 'Open'}</dd></div></dl><div class="ft-order-actions"><button class="btn small" data-ft-amend="${o.id}" ${busy || disabled() ? 'disabled' : ''}>Amend</button><button class="btn small danger" data-ft-withdraw="${o.id}" ${busy || settings.offline ? 'disabled' : ''}>Withdraw</button></div></div><button class="ft-swipe-action" data-ft-withdraw="${o.id}" tabindex="-1">Withdraw</button></li>`; }).join('')}</ul>
      <p class="tiny muted ft-sheet-hint">${'ontouchstart' in window || k.variant === 'mobile' ? 'Swipe left to withdraw an order.' : 'Drag an order to another price level to amend its price.'}</p></div>`;
  }
  function settingsMenu(k) {
    if (!k.settings) return '';
    const sw = (key, label, hint) => `<label class="ft-switch"><input type="checkbox" data-ft-setting="${key}" ${settings[key] ? 'checked' : ''}><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span></label>`;
    return `<div class="ft-settings" role="dialog" aria-label="Fast Order settings"><h4>Fast Order settings</h4>${sw('confirm', 'Confirm before submitting', 'Uncheck to submit future Fast Orders directly when you select Buy or Sell.')}
      <div class="ft-field"><label>Price levels per side</label><div class="hub-seg">${[10, 15, 25].map(n => `<button class="${settings.levels === n ? 'active' : ''}" data-ft-levels="${n}">${n}</button>`).join('')}</div></div>
      <h4>Simulate order conditions</h4>${sw('offline', 'Disconnected')}${sw('halt', 'Market closed to orders')}
      ${k.variant !== 'mobile' ? `<button class="btn small" data-ft-mobile>${icon('smartphone')}Mobile preview</button>` : ''}</div>`;
  }
  function panel(code, key, variant = 'widget') {
    const s = st(code); if (!s) return '<div class="empty"><strong>Select a stock.</strong></div>';
    const k = get(key); k.variant = variant; if (k.code !== code) { Object.assign(k, { code, anchor: null, sel: null, sheet: null, msg: null, err: null, center: true, loaded: automated }); }
    if (!k.loaded) { setTimeout(() => { k.loaded = true; refresh(); }, 450); }
    let head = variant === 'mobile'
      ? `<div class="ft-m-top"><button class="icon-btn small" data-ft-mobile-close aria-label="Back">${icon('arrow-left')}</button>${MAPSHub.logo(s)}<div class="ft-id"><button class="sd-stock-link" data-detail-stock="${s.code}">${s.code}</button><span data-ft-live-px>${fmt(s.price)} ${changeText(s)}</span></div><button class="icon-btn small" data-ft-info="${s.code}" aria-label="Stock information">${icon('info')}</button></div><div class="ft-m-tabs" role="tablist">${['Beli', 'Jual', 'Fast'].map(t => `<button role="tab" class="${k.tab === t ? 'active' : ''}" aria-selected="${k.tab === t}" data-ft-tab="${t}">${t === 'Beli' ? 'Buy' : t === 'Jual' ? 'Sell' : 'Fast Order'}</button>`).join('')}</div>`
      : `<div class="ft-head"><div class="ft-title">${icon('zap')}<strong>Fast Order</strong></div><div class="hub-row"><button class="icon-btn small ${k.settings ? 'active' : ''}" data-ft-settings aria-label="Fast Order settings" aria-expanded="${k.settings}">${icon('settings')}</button>${variant === 'dock' ? `<button class="icon-btn small" data-ft-expand aria-pressed="${dockMax}" aria-label="${dockMax ? 'Restore panel' : 'Expand panel'}" title="${dockMax ? 'Restore panel (Esc)' : 'Expand panel'}">${icon(dockMax ? 'minimize-2' : 'maximize-2')}</button><button class="icon-btn small" data-ft-close aria-label="Close Fast Order">${icon('x')}</button>` : ''}</div></div>
         <div class="ft-identity">${MAPSHub.logo(s)}<div class="ft-id"><button class="sd-stock-link" data-detail-stock="${s.code}">${s.code}</button></div><div class="ft-px" data-ft-live-px>${fmt(s.price)} ${changeText(s)}</div></div>`;
    if(variant==='dock'){const change=s.price-s.prev;head=`<div class="po-stock-quote"><div class="po-stock-name"><span data-ft-stock-slot>${MAPSStockPicker.trigger(code,'Search stocks for Fast Order','data-ft-stock-search="open"')}</span></div><div class="po-stock-price" data-ft-live-px><strong>${fmt(s.price)}</strong><span class="${cls(change)}">${change>=0?'+':''}${fmt(change)} (${signed(pct(s))})</span></div><button class="icon-btn" data-ft-golast aria-label="Reset Fast Order price" title="Reset Fast Order price">${icon('rotate-ccw')}</button></div>`}
    if (variant === 'mobile' && k.tab !== 'Fast') return `<div class="ft ft-mobile" data-ft-key="${key}" data-ft-code="${code}">${head}<div class="empty"><strong>${k.tab === 'Beli' ? 'Buy order' : 'Sell order'}</strong><p>Open the order ticket to enter price and quantity.</p><button class="btn ${k.tab === 'Beli' ? 'buy' : 'sell'}" data-ft-ticket="${k.tab === 'Beli' ? 'Buy' : 'Sell'}">${k.tab === 'Beli' ? 'Open buy ticket' : 'Open sell ticket'}</button></div></div>`;
    const lotBad = k.err === 'lot';
    const controls=`<div class="ft-quick-order"><div class="ft-trading-balance"><span>Max Cash</span><strong data-ft-balance>${rp(Math.max(0,limit()))}</strong><span>Max Limit</span><strong>${state.tradingLimit==null?'—':rp(state.tradingLimit)}</strong></div><div class="ft-quick-fields"><label>Lot<input id="ft-lot-${key}" data-ft-lot aria-label="Quantity (lots)" type="number" min="1" step="1" placeholder="Min. 1" value="${esc(String(k.lot))}" aria-invalid="${lotBad}"></label><label class="ft-quick-total">Total<output data-ft-total>${quickTotal(s,k)}</output></label><div class="ft-quick-max"><button class="btn small" data-ft-max="Buy">Max Buy</button><button class="btn small" data-ft-max="Sell">Max Sell</button></div></div><div class="order-size-slider"><label for="ft-size-${key}">Max Cash</label><output for="ft-size-${key}">${k.cashPercent||1}%</output>${orderSizingSlider('ft-size-'+key,k.cashPercent||1,'data-ft-cash-percent')}</div><div class="ft-quick-shortcuts"><div class="ft-sizing-mode" role="group" aria-label="Quantity sizing"><button data-ft-sizing="lot" class="icon-btn ${k.sizing==='lot'?'active':''}" aria-label="Lot shortcuts" aria-pressed="${k.sizing==='lot'}">${icon('layers')}</button><button data-ft-sizing="percent" class="icon-btn ${k.sizing==='percent'?'active':''}" aria-label="Percentage shortcuts" aria-pressed="${k.sizing==='percent'}">${icon('percent')}</button></div>${(k.sizing==='percent'?[10,25,50,75,100]:[100,200,300,500]).map(n=>`<button class="btn small" data-ft-quick-lot="${n}">${n}${k.sizing==='percent'?'%':''}</button>`).join('')}${k.sizing==='lot'?[10,50].map(n=>`<button class="btn small" data-ft-add-lot="${n}">+${n}</button>`).join(''):''}</div></div>`;
    const msg = lotBad ? { tone: 'err', text: 'Enter the order quantity.' } : k.msg;
    const body = !k.loaded
      ? `<div class="ft-skeleton" aria-busy="true" aria-label="Loading…">${Array.from({ length: 10 }, () => '<i></i>').join('')}</div>`
      : `<div class="ft-main"><div class="ft-main-l"><div class="ft-ladder-wrap"><div class="ft-ladder-scroll" data-ft-scroll><table class="ft-ladder" aria-label="Price ladder ${s.code}"><thead><tr><th class="ft-buy">Buy</th><th title="Buyer-initiated matched lots (HAKA), recent trades">Done Buy</th><th>Bid Vol</th><th>Price</th><th>Offer Vol</th><th title="Seller-initiated matched lots (HAKI), recent trades">Done Sell</th><th class="ft-sell">Sell</th></tr></thead><tbody data-ft-rows>${rows(s, k)}</tbody><tfoot data-ft-totals>${totals(s, k)}</tfoot></table></div><button class="ft-golast" data-ft-golast hidden>${icon('crosshair')}Go to Last Price</button></div>
        <div class="ft-bulk">${[['Buy','Withdraw All Buy','W. Buy'],['All','Withdraw All','Withdraw All'],['Sell','Withdraw All Sell','W. Sell']].map(([side,label,short])=>`<button class="btn small ${side==='All'?'ft-withdraw-both':''}" data-ft-withdraw-all="${side}" aria-label="${label}" title="${label}" ${myOrders(code).some(o=>side==='All'||o.side===side)&&!settings.offline?'':'disabled'}><span class="ft-bulk-long">${label}</span><span class="ft-bulk-short" aria-hidden="true">${short}</span></button>`).join('')}</div></div>
        <div class="ft-main-r">${variant !== 'mobile' ? activeList(s, k) : ''}
        ${variant !== 'mobile' ? `<div class="ft-rt"><button class="ft-rt-head" data-ft-rt aria-expanded="${k.rt}">${icon('activity')}Running Trade ${s.code}${icon(k.rt ? 'chevron-up' : 'chevron-down')}</button>${k.rt ? `<ul class="ft-rt-list" data-ft-rt-list>${tape(s)}</ul>` : ''}</div>` : ''}</div></div>`;
    return `<div class="ft ft-${variant}" data-ft-key="${key}" data-ft-code="${code}">${head}${variant === 'mobile' ? `<div class="ft-m-sub">${controls.replace('ft-controls', 'ft-controls ft-m-controls')}</div>` : controls}${settingsMenu(k)}${banner(s, k)}${msg ? `<div class="ft-msg ${msg.tone}" role="${msg.tone === 'err' ? 'alert' : 'status'}">${icon(msg.tone === 'err' ? 'circle-alert' : msg.tone === 'ok' ? 'circle-check' : 'info')}<span>${msg.text}</span></div>` : ''}${body}${sheet(s, k)}</div>`;
  }
  function activeList(s, k) {
    const list = myOrders(s.code).sort((a, b) => b.price - a.price);
    return `<div class="ft-active"><div class="ft-active-head">${icon('list-checks')}Active orders · ${s.code}<span>${list.length}</span></div>${list.length ? `<ul>${list.map(o => `<li><span class="ft-side ${o.side.toLowerCase()}">${o.side}</span><b>${fmt(o.price)}</b><span>${fmt(o.lot - o.filled)} / ${fmt(o.lot)} lot</span><em>${o.status === 'Partial' ? 'Partially filled' : 'Open'}</em><button class="btn small" data-ft-marker="${o.side}" data-ft-price="${o.price}">View details</button></li>`).join('')}</ul>` : '<p class="tiny muted">No active orders. Select a price level to place an order.</p>'}</div>`;
  }
  function tape(s) {
    const t = window.MAPSLive ? MAPSLive.tape(s.code, 12).slice(0, 12) : [];
    return t.map(x => `<li data-trade-id="${x.id}"><time>${x.time.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta' })}</time><b class="${x.price > s.prev ? 'up' : x.price < s.prev ? 'down' : 'flat'}">${fmt(x.price)}</b><span>${fmt(x.lot)}</span><em>${x.side === 'Buy' ? 'B' : 'S'}</em></li>`).join('') || '<li class="muted" data-trade-id="empty">No trades yet.</li>';
  }

  // ---------- dock and mobile preview (outside #app, refreshed after every render) ----------
  function dockEl() { let el = document.getElementById('ft-dock'); if (!el) { el = document.createElement('aside'); el.id = 'ft-dock'; el.setAttribute('aria-label', 'Order and Fast Order'); document.body.appendChild(el); } return el; }
  function mobileEl() { let el = document.getElementById('ft-mobile'); if (!el) { el = document.createElement('div'); el.id = 'ft-mobile'; document.body.appendChild(el); } return el; }
  function paintOuter() {
    const d = dockEl();
    document.body.classList.toggle('ft-dock-open', !!dockCode);
    document.body.classList.toggle('ft-dock-max', !!dockCode && dockMax);
    const {min,max}=dockBounds();
    const width=dockWidth();
    document.documentElement.style.setProperty('--ft-dock-w',width+'px');
    if (dockCode) {
      const previous=d.querySelector('[data-trade-activity-scroll]');
      const scrollPosition=previous?.dataset.tradeActivityScroll===activityTab?[previous.scrollLeft,previous.scrollTop]:null;
      const top=document.querySelector('.topbar')?.getBoundingClientRect().bottom||58,foot=document.querySelector('.market-footer')?.getBoundingClientRect().height||34;
      d.style.top=top+'px';d.style.bottom=foot+'px';d.dataset.mode=dockMode;d.classList.toggle('trade-market-hidden',!sharedMarketVisible);
      d.innerHTML=(dockMax||min===max?'':`<div class="ft-resize" data-ft-resize role="separator" aria-orientation="vertical" aria-label="Resize trading panel" aria-valuenow="${width}" aria-valuemin="${min}" aria-valuemax="${max}" tabindex="0"></div>`)+`<header class="trade-dock-header"><div class="trade-mode-tabs" role="tablist" aria-label="Trading mode">${[['order','Order'],['fast','Fast Order']].map(([mode,label])=>`<button id="trade-mode-${mode}" role="tab" aria-controls="trade-dock-content" aria-selected="${dockMode===mode}" tabindex="${dockMode===mode?0:-1}" data-trade-mode="${mode}" class="${dockMode===mode?'active':''}">${label}</button>`).join('')}</div><div class="trade-dock-actions">${dockMode==='fast'?`<button class="icon-btn small" data-trade-settings aria-label="Fast Order settings" aria-expanded="${get('dock').settings}">${icon('settings')}</button>`:''}<button class="icon-btn small" data-trade-close aria-label="Close trading panel">${icon('x')}</button></div></header><div class="trade-dock-body">${dockMode==='fast'?tradeActivity(width):''}<div id="trade-dock-content" class="trade-dock-content" role="tabpanel" tabindex="0" aria-labelledby="trade-mode-${dockMode}"></div>${dockMode==='order'?activityResizeHandle()+tradeActivity(width):''}${marketToggle()}${sharedMarket()}</div>`;
      const content=d.querySelector('.trade-dock-content');
      if(dockMode==='order'){MAPSPortfolio.mount(content,dockCode,dockSide,orderKeep,dockPrice,state.orders.find(o=>o.id===pickedOrderId));orderKeep=true;dockPrice=undefined}else content.innerHTML=panel(dockCode,'dock','dock');
      if(dockMode==='order')mountActivityResize(d);
      if(scrollPosition)d.querySelector('[data-trade-activity-scroll]')?.scrollTo(...scrollPosition);
    } else d.innerHTML='';
    const m = mobileEl();
    m.innerHTML = mobileCode ? `<div class="ft-m-backdrop" data-ft-mobile-close></div><div class="ft-phone" role="dialog" aria-label="Fast Order mobile preview"><div class="ft-phone-notch"></div>${panel(mobileCode, 'mobile', 'mobile')}</div><p class="ft-m-caption">Pratinjau mobile · data dan order sama dengan terminal</p>` : '';
  }
  const activityTabs=[['portfolio','Portfolio'],['orders','Order List'],['history','History']];
  function tradeActivity(width){
    const expanded=activityExpanded??(width>=750||(width>=700&&innerHeight>=800));
    let body;
    if(activityTab==='portfolio'){
      body=state.holdings.length?positionsTable(false,state.holdings,true):'<p class="muted">No holdings yet</p>';
    }else if(activityTab==='orders'){
      body=ordersTable(false,{rows:state.orders,tab:'Orders',selectable:false,orderList:true,pickedOrderId,emptyMessage:'<p class="empty">No orders yet</p>'});
    }else{
      body=ordersTable(true,{rows:filteredOrders('Executions','All',''),tab:'Executions',showActions:false,emptyMessage:'<p class="empty">No executions yet</p>'});
    }
    return `<section id="trade-activity" class="trade-activity" aria-label="Trading activity">
      <div class="trade-activity-header">
       <div class="hub-chips" role="tablist" aria-label="Trading activity">${activityTabs.map(([id,label])=>`<button type="button" id="trade-activity-${id}" class="chip" role="tab" aria-controls="trade-activity-panel" aria-selected="${activityTab===id}" tabindex="${activityTab===id?0:-1}" data-trade-activity-tab="${id}">${label}</button>`).join('')}</div>
       <button type="button" class="icon-btn small" data-trade-activity-toggle aria-controls="trade-activity-panel" aria-expanded="${expanded}" aria-label="${expanded?'Collapse':'Expand'} trading activity">${icon(expanded?'chevron-down':'chevron-up')}</button>
      </div>
      <div id="trade-activity-panel" role="tabpanel" aria-labelledby="trade-activity-${activityTab}" ${expanded?'':'hidden'}>
       ${activityTab==='orders'?`<div class="order-list-balances">${orderBalance(buyingPower())}</div>`:''}
       <div class="trade-activity-scroll" tabindex="0" data-trade-activity-scroll="${activityTab}" aria-label="${activityTabs.find(([id])=>id===activityTab)[1]}">${body}</div>
      </div>
    </section>`;
  }
  function activityResizeHandle(){
    return '<div class="trade-activity-resize" data-trade-activity-resize role="separator" aria-orientation="horizontal" aria-label="Resize trading activity" aria-controls="trade-activity" tabindex="0"></div>';
  }
  function mountActivityResize(dock){
    const handle=dock.querySelector('[data-trade-activity-resize]'),panel=dock.querySelector('#trade-activity-panel');
    if(panel.hidden){handle.hidden=true;return}
    const body=handle.parentElement,style=getComputedStyle(body);
    const activity=dock.querySelector('#trade-activity');
    const padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
    const height=body.clientHeight-padding;
    const min=Math.min(144,Math.floor(height*.45));
    const max=Math.max(min,activity.offsetHeight,Math.floor(height-handle.offsetHeight-Math.min(280,height*.58)));
    const clamp=value=>Math.min(max,Math.max(min,Math.round(value)));
    const update=value=>{
      const next=clamp(value);
      body.style.setProperty('--order-dock-rows',`minmax(0,1fr) auto ${next}px`);
      handle.setAttribute('aria-valuenow',next);
      return next;
    };
    handle.setAttribute('aria-valuemin',min);
    handle.setAttribute('aria-valuemax',max);
    if(activityHeight===undefined)handle.setAttribute('aria-valuenow',activity.offsetHeight);
    else update(activityHeight);
    let pointer;
    handle.addEventListener('pointerdown',e=>{
      if(e.button!==0||pointer)return;
      e.preventDefault();
      handle.focus({preventScroll:true});
      pointer={id:e.pointerId,y:e.clientY,height:activity.offsetHeight};
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove',e=>{
      if(pointer?.id===e.pointerId)activityHeight=update(pointer.height+pointer.y-e.clientY);
    });
    handle.addEventListener('lostpointercapture',()=>{pointer=null});
    handle.addEventListener('keydown',e=>{
      const next={ArrowUp:activity.offsetHeight+16,ArrowDown:activity.offsetHeight-16,Home:min,End:max}[e.key];
      if(next===undefined)return;
      e.preventDefault();
      activityHeight=update(next);
    });
  }
  function selectActivity(tab){
    activityTab=tab;
    activityExpanded=true;
    refresh();
    document.getElementById('trade-activity-'+tab)?.focus({preventScroll:true});
  }
  const dockWidthKey=()=>dockMode==='order'?'orderDockW':'dockW';
  const marketWidth=()=>sharedMarketVisible?0:320;
  function dockBounds(){
    if(innerWidth<=600)return {min:innerWidth,max:innerWidth};
    const available=Math.floor(innerWidth-(document.querySelector('.rail')?.getBoundingClientRect().right||76));
    const max=dockMax?available:Math.min(available,Math.max(900,available-180));
    return {min:Math.min(max,sharedMarketVisible?620:420),max};
  }
  function dockWidth(){
    const {min,max}=dockBounds(),key=dockWidthKey();
    return dockMax?max:Math.min(max,Math.max(min,(settings[key]||defaults[key])-marketWidth()));
  }
  function marketToggle(){return `<button class="trade-market-toggle" data-trade-market-toggle aria-controls="trade-shared-market" aria-expanded="${sharedMarketVisible}" aria-label="${sharedMarketVisible?'Hide':'Show'} orderbook and running trade" title="${sharedMarketVisible?'Hide':'Show'} orderbook and running trade">${icon(sharedMarketVisible?'chevron-right':'chevron-left')}</button>`}
  function toggleSharedMarket(){sharedMarketVisible=!sharedMarketVisible;const dock=dockEl();dock.classList.toggle('trade-market-hidden',!sharedMarketVisible);const market=dock.querySelector('.trade-shared-market');if(market)market.hidden=!sharedMarketVisible;dock.querySelector('[data-trade-market-toggle]').outerHTML=marketToggle();const handle=dock.querySelector('[data-ft-resize]');if(handle){handle.setAttribute('aria-valuemin',dockBounds().min);handle.setAttribute('aria-valuenow',dockWidth())}document.documentElement.style.setProperty('--ft-dock-w',dockWidth()+'px');icons();dock.querySelector('[data-trade-market-toggle]')?.focus()}
  function sharedMarket(){return `<aside id="trade-shared-market" ${sharedMarketVisible?'':'hidden'} class="po-market-panel trade-shared-market" aria-label="Shared orderbook and running trade"><div class="po-market-heading"><div role="tablist" aria-label="Shared market data">${['Orderbook','Running trade'].map(tab=>`<button id="trade-market-${tab==='Orderbook'?'book':'tape'}" role="tab" data-trade-market-tab="${tab}" aria-controls="trade-market-content" aria-selected="${sharedMarketTab===tab}" tabindex="${sharedMarketTab===tab?0:-1}" class="${sharedMarketTab===tab?'active':''}">${tab==='Running trade'?'Running Trade':tab}</button>`).join('')}</div><button class="icon-btn" data-trade-market-refresh aria-label="Refresh shared market data">${icon('refresh-cw')}</button></div><div id="trade-market-content" class="po-market-content" role="tabpanel" tabindex="0" aria-labelledby="trade-market-${sharedMarketTab==='Orderbook'?'book':'tape'}">${sharedMarketTab==='Running trade'&&window.MAPSMarkets?MAPSMarkets.embeddedRunningTrade():MAPSPortfolio.marketContent(dockCode,sharedMarketTab)}</div></aside>`}
  function paintSharedMarket(){const host=document.querySelector('.trade-shared-market');if(!host)return;host.outerHTML=sharedMarket();icons()}
  function restoreScroll() {
    document.querySelectorAll('[data-ft-key]').forEach(el => {
      const k = get(el.dataset.ftKey), sc = el.querySelector('[data-ft-scroll]'); if (!sc) return;
      if (k.center) { const last = sc.querySelector('.ft-row.last'); if (last) sc.scrollTop = last.offsetTop - sc.clientHeight / 2 + last.offsetHeight; k.center = false; k.scroll = sc.scrollTop; }
      else if (k.scroll !== null) sc.scrollTop = k.scroll;
      goLastVisibility(el);
    });
  }
  function goLastVisibility(el) {
    const sc = el.querySelector('[data-ft-scroll]'), btn = el.querySelector('.ft-golast'), last = sc?.querySelector('.ft-row.last'); if (!sc || !btn) return;
    const head = sc.querySelector('thead')?.offsetHeight || 0;
    const foot = sc.querySelector('tfoot')?.offsetHeight || 0;
    btn.hidden = !!last && last.offsetTop >= sc.scrollTop + head && last.offsetTop + last.offsetHeight <= sc.scrollTop + sc.clientHeight - foot;
  }
  const baseRender = window.render;
  window.render = function () { baseRender(); paintOuter(); icons(); restoreScroll(); };
  function refresh() { render(); }

  // ---------- live updates in place (ladder rows keep their price levels) ----------
  setInterval(() => {
    if (dragging || sessionInfo().tone !== 'open') return;
    document.querySelectorAll('[data-ft-key]').forEach(el => {
      const k = get(el.dataset.ftKey), s = st(el.dataset.ftCode); if (!s || !k.loaded) return;
      if (el.contains(document.activeElement) && document.activeElement.matches('input')) return;
      const px = el.querySelector('[data-ft-live-px]');
      if (px) MAPSLive.syncBook(px, k.variant==='dock'
        ? `<strong>${fmt(s.price)}</strong><span class="${cls(s.price-s.prev)}">${s.price-s.prev>=0?'+':''}${fmt(s.price-s.prev)} (${signed(pct(s))})</span>`
        : `${fmt(s.price)} ${changeText(s)}`);
      const body = el.querySelector('[data-ft-rows]');
      if (body) MAPSLive.syncBook(body, rows(s, k));
      const tot = el.querySelector('[data-ft-totals]');
      if (tot) MAPSLive.syncBook(tot, totals(s, k));
      updateQuickTotal(el,k,s);
      const balance=el.querySelector('[data-ft-balance]');if(balance)balance.textContent=rp(Math.max(0,limit()));
      const rt = el.querySelector('[data-ft-rt-list]'); if (rt) MAPSLive.syncTape(rt, tape(s));
      goLastVisibility(el);
    });
  }, 1000);

  // ---------- actions ----------
  const keyOf = t => t.closest('[data-ft-key]')?.dataset.ftKey;
  const ctx = t => { const key = keyOf(t); return key ? { key, k: get(key), code: t.closest('[data-ft-key]').dataset.ftCode } : null; };
  const later = (ms, fn) => setTimeout(fn, automated ? 30 : ms);
  function maxBuy(s,percent=100){return Math.min(100000,Math.max(0,Math.floor(limit()*percent/100/(s.price*100*(1+T().fee('Buy'))))))}
  function quickTotal(s,k){return fmt((k.sel?.price??s.price)*(Number(k.lot)||0)*100)}
  function updateQuickTotal(el,k,s){const out=el.querySelector('[data-ft-total]');if(out)out.textContent=quickTotal(s,k)}
  function validLot(k) { const n = Number(String(k.lot).replace(/[^\d]/g, '')); return Number.isInteger(n) && n >= 1 ? n : 0; }
  function choose(c, side, price) {
    const { k, code } = c, s = st(code), lot = validLot(k);
    k.msg = null; k.err = null; k.sheet = null;k.skipNext=false;
    if (disabled()) return;
    if (!lot) { k.err = 'lot'; k.sel = null; refresh(); document.getElementById('ft-lot-' + c.key)?.focus(); return; }
    k.lot = lot;
    if (side === 'Sell' && T().available(state, code) < 1) { k.sel = null; k.msg = { tone: 'err', text: `No ${code} lots are available to sell.` }; refresh(); return; }
    const error = T().validate(state, stocks, { code, side, price, lot, market:k.market });
    if (error) {
      const need = price * lot * 100 * (1 + T().fee('Buy'));
      k.sel = null; k.msg = { tone: 'err', text: side === 'Buy' && /buying power/i.test(error) ? `Insufficient buying power. Required: ${rp(need)}. Available: ${rp(Math.max(0, limit()))}.` : /insufficient available shares/i.test(error) ? `Sell quantity exceeds the available ${fmt(T().available(state, code))} lots.` : error };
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
      k.msg = ord.status === 'Filled' ? { tone: 'ok', text: `Order filled · ${side} ${fmt(lot)} lots of ${code} at ${rp(price)}.` } : { tone: 'ok', text: `Order submitted · ${side} ${fmt(lot)} lots of ${code} at ${rp(price)}.` };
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
      k.msg = { tone: 'ok', text: n ? `Orders withdrawn: ${fmt(n)}.` : 'The order is no longer open.' }; toast(k.msg.text); refresh();
    });
  }
  function amendSend(c) {
    const { k, code } = c, sh = k.sheet, o = state.orders.find(x => x.id === sh.id); if (!o) return;
    const price = Number(String(sh.price2).replace(/[^\d]/g, '')), lot = Number(String(sh.lot2).replace(/[^\d]/g, ''));
    const error = T().validate(state, stocks, { code, side: o.side, price, lot }, o.id);
    if (error) { sh.err = /buying power/i.test(error) ? 'Insufficient buying power to amend this order.' : /filled lots/.test(error) ? 'Quantity must be at least the filled quantity.' : /increment/.test(error) ? `Enter a price in increments of Rp${T().tick(price)}.` : error; refresh(); return; }
    k.busy = { kind: 'amend', ids: [o.id], label: 'Submitting amendment…' }; refresh();
    later(600, () => {
      o.price = price; o.lot = lot; o.amended = true;
      if (T().executable(stocks, o)) T().fill(state, stocks, o);
      persist(); k.busy = null; k.sheet = null;
      k.msg = { tone: 'ok', text: o.status === 'Filled' ? `Order amended and filled at ${rp(price)}.` : `Order amended · ${fmt(lot - o.filled)} lots remaining at ${rp(price)}.` }; toast(k.msg.text); refresh();
    });
  }
  function openAmend(c, id, price) { const o = state.orders.find(x => x.id === id); if (!o) return; c.k.sheet = { mode: 'amend', id, side: o.side, price: o.price, price2: price ?? o.price, lot2: o.lot, err: null }; refresh(); }

  document.addEventListener('click', e => {
    const t = e.target, c = ctx(t);
    const activity=t.closest('[data-trade-activity-tab]');
    if(activity){selectActivity(activity.dataset.tradeActivityTab);return}
    const activityToggle=t.closest('[data-trade-activity-toggle]');
    if(activityToggle){
      activityExpanded=activityToggle.getAttribute('aria-expanded')!=='true';
      refresh();
      document.querySelector('[data-trade-activity-toggle]')?.focus({preventScroll:true});
      return;
    }
    const amend=t.closest('[data-dock-amend]');
    if(amend){
      const order=state.orders.find(o=>o.id===amend.dataset.dockAmend);
      if(!order||!isOpen(order)){toast('This order is no longer actionable.');return}
      closeModal();
      openOrder(order.code,order.side,false,order.price,order.id);
      return;
    }
    const orderRow=t.closest('[data-dock-order-row]');
    if(orderRow&&(t.closest('[data-dock-order-pick]')||!t.closest('button,a,input'))){
      const order=state.orders.find(o=>o.id===orderRow.dataset.dockOrderRow);
      if(order)showOrderDetail(order);
      return;
    }
    if(t.closest('[data-trade-market-toggle]')){toggleSharedMarket();return}
    const marketTab=t.closest('[data-trade-market-tab]');if(marketTab){sharedMarketTab=marketTab.dataset.tradeMarketTab;paintSharedMarket();document.querySelector('[data-trade-market-tab="'+sharedMarketTab+'"]')?.focus();return}
    if(t.closest('[data-trade-market-refresh]')){paintSharedMarket();return}
    const bookPrice=t.closest('.trade-shared-market [data-po-book-price]');if(bookPrice){MAPSPortfolio.usePrice(dockCode,Number(bookPrice.dataset.poBookPrice));return}
    const mode=t.closest('[data-trade-mode]');if(mode){switchMode(mode.dataset.tradeMode);return}
    if(t.closest('[data-trade-close]')){window.MAPSStockPicker?.close();dockCode=null;pickedOrderId=undefined;dockMax=false;refresh();return}
    if(t.closest('[data-trade-settings]')){get('dock').settings=!get('dock').settings;refresh();return}
    if (t.closest('[data-ft-mobile-close]')) { mobileCode = null; refresh(); return; }
    if (!c) return;
    const { k } = c, q = sel => t.closest(sel);
    let el;
    if(q('[data-ft-stock-search]')){const slot=t.closest('[data-ft-key]').querySelector('[data-ft-stock-slot]');MAPSStockPicker.open({slot,label:'Search stocks for Fast Order',caption:'Fast Order',getCode:()=>dockCode,getRecent:()=>k.recent||[],setRecent:codes=>{k.recent=codes},restore:()=>MAPSStockPicker.trigger(dockCode,'Search stocks for Fast Order','data-ft-stock-search="open"'),onSelect:(code,remember)=>{remember();dockCode=code;MAPSPortfolio.syncStock(code);refresh()}});return}
    if((el=q('[data-ft-sizing]'))){k.sizing=el.dataset.ftSizing;return refresh()}
    if((el=q('[data-ft-max]'))){k.lot=el.dataset.ftMax==='Buy'?maxBuy(st(c.code)):T().available(state,c.code);k.sel=null;k.err=null;return refresh()}
    if((el=q('[data-ft-quick-lot]'))){const n=Number(el.dataset.ftQuickLot);if(k.sizing==='percent')k.cashPercent=n;k.lot=k.sizing==='percent'?maxBuy(st(c.code),n):n;k.sel=null;k.err=null;return refresh()}
    if((el=q('[data-ft-add-lot]'))){k.lot=validLot(k)+Number(el.dataset.ftAddLot);k.sel=null;k.err=null;return refresh()}
    if ((el = q('[data-ft-act]'))) return choose(c, el.dataset.ftAct, Number(el.dataset.ftPrice));
    if ((el = q('[data-ft-marker]'))) { k.sel = null; k.sheet = { mode: 'list', side: el.dataset.ftMarker, price: Number(el.dataset.ftPrice) }; return refresh(); }
    if (q('[data-ft-send]')) {if(k.skipNext){settings.confirm=false;k.skipNext=false;save()}return send(c)}
    if (q('[data-ft-cancel]')) { k.sel = null;k.skipNext=false; return refresh(); }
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
      const side = el.dataset.ftWithdrawAll, list = myOrders(c.code).filter(o => side==='All'||o.side === side), lots = list.reduce((t, o) => t + o.lot - o.filled, 0);
      modal(side==='All'?'Withdraw all orders?':`Withdraw all ${side.toLowerCase()} orders?`, `<p><b>${c.code}</b> · ${fmt(list.length)} ${list.length===1?'order':'orders'} · ${fmt(lots)} lots will be withdrawn.</p>`, btn('Cancel', 'close', '') + `<button class="btn ${side==='All'?'primary':side === 'Buy' ? 'buy' : 'sell'}" data-ft-withdraw-confirm="${c.key}|${c.code}|${side}">Withdraw</button>`);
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
    withdraw({ key, k: get(key), code }, myOrders(code).filter(o => side==='All'||o.side === side).map(o => o.id), 'Withdraw…');
  });
  document.addEventListener('input', e => {
    const c = ctx(e.target); if (!c) return;
    if(e.target.matches('[data-ft-cash-percent]')){
      c.k.cashPercent=Number(e.target.value);c.k.lot=maxBuy(st(c.code),c.k.cashPercent);c.k.err=null;
      paintOrderSizingSlider(e.target,c.k.cashPercent);
      const panel=e.target.closest('[data-ft-key]');panel.querySelector('[data-ft-lot]').value=c.k.lot;e.target.parentElement.querySelector('output').textContent=c.k.cashPercent+'%';updateQuickTotal(panel,c.k,st(c.code));return;
    }
    if (e.target.matches('[data-ft-lot]')) { c.k.lot = e.target.value.replace(/[^\d]/g, ''); c.k.err = null; if (e.target.value !== c.k.lot) e.target.value = c.k.lot; updateQuickTotal(e.target.closest('[data-ft-key]'),c.k,st(c.code)); }
    if (e.target.id === 'ft-amend-price') { c.k.sheet.price2 = e.target.value.replace(/[^\d]/g, ''); c.k.sheet.err = null; }
    if (e.target.id === 'ft-amend-lot') { c.k.sheet.lot2 = e.target.value.replace(/[^\d]/g, ''); c.k.sheet.err = null; }
    if (c.k.sheet?.mode === 'amend' && /^ft-amend-/.test(e.target.id)) { const o = state.orders.find(x => x.id === c.k.sheet.id), est = e.target.closest('[data-ft-key]').querySelector('[data-ft-amend-est]'), rem = Math.max(0, Number(c.k.sheet.lot2) - (o?.filled || 0)); if (est) est.innerHTML = `Remaining after amendment: <b>${fmt(rem)} lot</b> · Estimated value ${rp(Number(c.k.sheet.price2) * rem * 100)}`; }
  });
  document.addEventListener('change', e => {
    if(e.target.matches('[data-ft-skip-next]')){const c=ctx(e.target);if(c)c.k.skipNext=e.target.checked;return}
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

  function setWidth(w){
    const {min,max}=dockBounds(),width=Math.round(Math.min(max,Math.max(min,w)));
    settings[dockWidthKey()]=width+marketWidth();
    document.documentElement.style.setProperty('--ft-dock-w',width+'px');
    document.querySelector('[data-ft-resize]')?.setAttribute('aria-valuenow',width);
  }
  document.addEventListener('pointerdown', e => {
    const handle=e.target.closest?.('[data-ft-resize]');
    if(!handle||e.button!==0||resizing)return;
    e.preventDefault();
    resizing={id:e.pointerId,x:e.clientX,width:dockWidth()};
    handle.setPointerCapture(e.pointerId);
    document.body.classList.add('ft-resizing');
  });
  document.addEventListener('pointermove', e => {
    if(resizing?.id===e.pointerId)setWidth(resizing.width+resizing.x-e.clientX);
  });
  function finishResize(e){
    if(resizing?.id!==e.pointerId)return;
    if(dockWidth()!==resizing.width)save();
    resizing=null;
    document.body.classList.remove('ft-resizing');
  }
  document.addEventListener('pointerup',finishResize);
  document.addEventListener('lostpointercapture',finishResize);
  document.addEventListener('dblclick', e => {
    if(!e.target.closest?.('[data-ft-resize]'))return;
    setWidth(defaults[dockWidthKey()]-marketWidth());
    save();
  });
  document.addEventListener('keydown', e => {
    if(!e.target.closest?.('[data-ft-resize]')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    setWidth(dockWidth()+(e.key==='ArrowLeft'?24:-24));
    save();
  });
  addEventListener('resize', () => { if (dockCode) paintOuter(); });

  // Swipe an order left in the sheet to reveal a quick Withdraw (mobile shortcut).
  let swipe = null;
  document.addEventListener('pointerdown', e => { const li = e.target.closest?.('[data-ft-swipe]'); if (!li || e.target.closest('button')) return; swipe = { li, x: e.clientX }; });
  document.addEventListener('pointermove', e => { if (!swipe) return; const dx = Math.min(0, Math.max(-96, e.clientX - swipe.x)); swipe.li.querySelector('.ft-order-main').style.transform = `translateX(${dx}px)`; swipe.dx = dx; });
  document.addEventListener('pointerup', () => { if (!swipe) return; const open = (swipe.dx || 0) < -48; swipe.li.classList.toggle('swiped', open); swipe.li.querySelector('.ft-order-main').style.transform = ''; swipe = null; });

  // ---------- entry points ----------
  function switchMode(mode){window.MAPSStockPicker?.close();dockMode=mode;refresh();document.getElementById('trade-mode-'+mode)?.focus()}
  document.addEventListener('keydown',e=>{const market=e.target.closest('[data-trade-market-tab]');if(market&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();sharedMarketTab=e.key==='Home'?'Orderbook':e.key==='End'?'Running trade':sharedMarketTab==='Orderbook'?'Running trade':'Orderbook';paintSharedMarket();document.querySelector('[data-trade-market-tab="'+sharedMarketTab+'"]')?.focus();return}const tab=e.target.closest('[data-trade-mode]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();switchMode(e.key==='Home'?'order':e.key==='End'?'fast':dockMode==='order'?'fast':'order')});
  document.addEventListener('keydown',e=>{
    if(!e.target.closest('[data-trade-activity-tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const i=activityTabs.findIndex(([id])=>id===activityTab),last=activityTabs.length-1;
    const next=e.key==='Home'?0:e.key==='End'?last:(i+(e.key==='ArrowLeft'?last:1))%activityTabs.length;
    selectActivity(activityTabs[next][0]);
  });
  function showOrderDetail(order){
    const footer=isOpen(order)
      ? `<button type="button" class="btn danger" data-action="withdraw-direct" data-id="${esc(order.id)}">Cancel Order</button><button type="button" class="btn primary" data-dock-amend="${esc(order.id)}">Amend</button>`
      : btn('Close','close','');
    modal('Order Detail',MAPSPerformance.orderDetailBody(order),footer);
  }
  function openOrder(code,side='Buy',keep=false,price,orderId){if(!keep)pickedOrderId=orderId;dockCode=st(code)?code:(state.stock||stocks[0].code);dockMode='order';dockSide=side||dockSide;dockPrice=price;orderKeep=keep;refresh();document.querySelector(orderId?'#ft-dock #portfolio-lot':'#ft-dock [data-po-stock-search]')?.focus({preventScroll:true})}
  function open(code) { if (!st(code)) return; dockMode='fast';dockCode = code; const k = get('dock'); if (k.code !== code) k.center = true; refresh(); setTimeout(() => document.getElementById('ft-lot-dock')?.focus(), 30); }
  actions['dock-holding-stock']=button=>{
    const code=button.dataset.code;
    if(!st(code))return;
    window.MAPSStockPicker?.close();
    orderKeep=!pickedOrderId;
    pickedOrderId=undefined;
    if(dockCode!==code){
      dockCode=code;
      if(orderKeep)MAPSPortfolio.syncStock(code);
      get('dock').center=true;
    }
    refresh();
    document.querySelector(`[data-action="dock-holding-stock"][data-code="${code}"]`)?.focus({preventScroll:true});
  };
  actions['fast-trade'] = button => dockCode ? (dockCode = null, refresh()) : open(button?.dataset.code||headerOrderCode()||stocks[0].code);
  window.MAPSWidgets?.register([{ id: 'fast-trade', name: 'Fast Order', category: 'Trading', icon: 'zap', description: 'Set the lot once, then buy or sell straight from the price ladder.', w: 4, h: 13, minW: 3, minH: 9, render: w => panel(w.code, 'w-' + w.id, 'widget') }]);
  function refreshTapes() {
    if (dragging) return;
    document.querySelectorAll('[data-ft-key]').forEach(el => {
      const s = st(el.dataset.ftCode), rt = el.querySelector('[data-ft-rt-list]');
      if (s && rt) MAPSLive.syncTape(rt, tape(s));
    });
  }
  window.MAPSFastTrade = { refreshTapes, open, openOrder, finishAmend:id=>{if(pickedOrderId===id){pickedOrderId=undefined;orderKeep=false}}, followStock:code=>{if(pickedOrderId||!dockCode||!st(code))return;window.MAPSStockPicker?.close();dockCode=code;orderKeep=true;window.MAPSPortfolio?.syncStock(code)}, depth:(code,price)=>depth(st(code),price,price), close: () => { dockCode = null; mobileCode = null; refresh(); }, mobile: code => { mobileCode = code; refresh(); }, panel, settings: () => ({ ...settings }) };
})();
