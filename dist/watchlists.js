'use strict';
/*
 * Watchlist groups (reference: mapping-fitur-watchlist-desktop.md, W01–W10).
 * Decisions the reference left open, made explicit here:
 *  - The active group and the active stock are separate: switching or emptying a group never clears the analysed stock.
 *  - "All Watchlist" combines every group and adds new stocks to "My watchlist". "Portfolio" mirrors current holdings.
 *  - Sort and pins are stored per group; pinned rows always stay on top in pin order.
 *  - Remove in a custom group affects only that group; Remove in All Watchlist clears all group memberships. Deleting a group needs confirmation; "My watchlist" cannot be deleted.
 */
(() => {
  const H = window.MAPSHub;
  const KEY = 'maps-watchlists-v1', DEFAULT = 'default', MAX_NAME = 30;
  const SORTS = ['Alphabetical', 'Price', 'Price Change (%)', 'Volume', 'Value', 'Market Cap', 'Current PE Ratio (TTM)', 'Current Price to Book Value', 'Return on Equity (TTM)', 'Dividend Yield'];

  let data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { data = null; }
  if (!data || !Array.isArray(data.groups)) {
    let legacy = null;
    try { legacy = JSON.parse(localStorage.getItem('maps-watch-codes') || 'null'); } catch { /* ignore */ }
    data = {
      active: DEFAULT,
      groups: [
        { id: DEFAULT, name: 'My watchlist', favorite: true, codes: Array.isArray(legacy) ? legacy : stocks.slice(0, 8).map(s => s.code), pinned: [], sort: { by: 'Alphabetical', dir: 'Ascending', custom: true } },
        { id: 'banks', name: 'Banks', favorite: false, codes: stocks.filter(s => s.sector === 'Banking').map(s => s.code), pinned: [], sort: { by: 'Price Change (%)', dir: 'Descending' } }
      ]
    };
  }
  for (const list of data.groups) {
    list.codes = MAPSInstruments.normalizeCodes(list.codes || []);
    list.pinned = MAPSInstruments.normalizeCodes(list.pinned || []);
  }
  const ui = { menu: '', q: '', renaming: '', adding: false, draftSort: null };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      localStorage.setItem('maps-watch-codes', JSON.stringify(group(DEFAULT).codes));
    } catch { toast('Browser storage is unavailable. Watchlist changes last for this session.'); }
  }
  const group = id => data.groups.find(g => g.id === id);
  const holdingsCodes = () => [...new Set((state.holdings || []).map(h => h.code))].filter(c => H.stockBy(c));
  function lists() {
    const union = [...new Set(data.groups.flatMap(g => g.codes))];
    return [
      { id: 'all', name: 'All Watchlist', codes: union, virtual: true },
      { id: 'portfolio', name: 'Portfolio', codes: holdingsCodes(), virtual: true },
      { id: 'demo-instruments', name: 'Rights, Warrants & ETFs', codes: MAPSInstruments.quotes().map(s=>s.code), virtual: true },
      ...data.groups.map(g => ({ ...g, virtual: false }))
    ];
  }
  const active = () => lists().find(l => l.id === data.active) || lists().find(l => l.id === DEFAULT);
  function codesFor(idOrName) { const l = lists().find(x => x.id === idOrName || x.name === idOrName); return l ? l.codes : []; }

  // ---------- mutations ----------
  function add(id, code) { const g = group(id); if (!g || g.codes.includes(code)) return false; g.codes.push(code); save(); return true; }
  function remove(id, code) {
    const groups=id==='all'?data.groups:[group(id)].filter(Boolean);
    if(!groups.length)return;
    for(const g of groups){
      g.codes=g.codes.filter(c=>c!==code);
      g.pinned=g.pinned.filter(c=>c!==code);
    }
    save();
  }
  function toggle(id, code) {
    if(codesFor(id).includes(code))remove(id,code);
    else add(id==='all'?DEFAULT:id,code);
  }
  function togglePin(id, code) { const g = group(id); if (!g) return; g.pinned = g.pinned.includes(code) ? g.pinned.filter(c => c !== code) : [...g.pinned, code]; save(); }
  function validName(name, exceptId) {
    const n = name.trim();
    if (!n) return 'Enter a watchlist name.';
    if (n.length > MAX_NAME) return `Use ${MAX_NAME} characters or fewer.`;
    if (['all watchlist', 'portfolio'].includes(n.toLowerCase()) || data.groups.some(g => g.id !== exceptId && g.name.toLowerCase() === n.toLowerCase())) return 'A watchlist with this name already exists.';
    return '';
  }
  function create(name) { const err = validName(name); if (err) { toast(err); return null; } const g = { id: crypto.randomUUID(), name: name.trim(), favorite: false, codes: [], pinned: [], sort: { by: 'Alphabetical', dir: 'Ascending' } }; data.groups.push(g); save(); return g; }

  // ---------- metrics for sorting / Complete mode ----------
  const num = (s, by) => {
    switch (by) {
      case 'Price': return s.price;
      case 'Price Change (%)': return pct(s);
      case 'Volume': return s.volumeRaw ?? magnitude(s.volume);
      case 'Value': return s.valueRaw ?? magnitude(s.value);
      case 'Market Cap': return magnitude(s.cap);
      case 'Current PE Ratio (TTM)': return s.pe ?? null;
      case 'Current Price to Book Value': return s.pb ?? null;
      case 'Return on Equity (TTM)': return s.roe ?? null;
      case 'Dividend Yield': return H.rand('dy' + s.code, 0, 7);
      default: return null;
    }
  };
  function sorted(l) {
    const g = group(l.id), sort = g?.sort || { by: 'Alphabetical', dir: 'Ascending' }, pins = g?.pinned || [];
    let rows = l.codes.map(c => H.stockBy(c)).filter(Boolean);
    if (!(g?.sort?.custom && sort.by === 'Alphabetical' && l.id === DEFAULT)) {
      rows.sort((a, b) => {
        if (sort.by === 'Alphabetical') return a.code.localeCompare(b.code);
        const x = num(a, sort.by), y = num(b, sort.by);
        if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1; // empty values always last
        return x - y;
      });
      if (sort.dir === 'Descending') { const nulls = rows.filter(s => sort.by !== 'Alphabetical' && num(s, sort.by) === null); rows = rows.filter(s => !nulls.includes(s)).reverse().concat(nulls); }
    }
    return [...pins.map(c => rows.find(s => s.code === c)).filter(Boolean), ...rows.filter(s => !pins.includes(s.code))];
  }

  // ---------- render ----------
  function groupMenu() {
    const all = lists();
    const row = l => {
      if (ui.renaming === l.id) return `<li class="wl-g-row editing"><form data-wl-rename-form="${l.id}"><input name="name" value="${esc(l.name)}" maxlength="${MAX_NAME}" aria-label="Watchlist name" required><button class="btn small primary">Save</button></form></li>`;
      return `<li class="wl-g-row ${l.id === data.active ? 'active' : ''}"><button class="wl-g-pick" data-wl-pick="${l.id}">${icon(l.id === 'all' ? 'layers' : l.id === 'portfolio' ? 'briefcase-business' : 'list')}<span>${esc(l.name)}</span><small>${l.codes.length}</small></button>${l.virtual ? '' : `<button class="icon-btn small ${l.favorite ? 'is-on' : ''}" data-wl-fav="${l.id}" aria-pressed="${!!l.favorite}" aria-label="${l.favorite ? 'Unfavorite' : 'Favorite'} ${esc(l.name)}" title="Favorite">${icon('star')}</button><button class="icon-btn small" data-wl-rename="${l.id}" aria-label="Rename ${esc(l.name)}" title="Rename">${icon('pencil')}</button>${l.id === DEFAULT ? '' : `<button class="icon-btn small" data-wl-delete="${l.id}" aria-label="Delete ${esc(l.name)}" title="Delete">${icon('trash-2')}</button>`}`}</li>`;
    };
    const favs = all.filter(l => !l.virtual && l.favorite), others = all.filter(l => !l.virtual && !l.favorite);
    return `<div class="wl-pop" role="dialog" aria-label="My Watchlist"><strong class="wl-pop-title">My Watchlist</strong><ul>${all.filter(l => l.virtual).map(row).join('')}</ul>${favs.length ? `<p class="wl-pop-label">${icon('star')}Favorite</p><ul>${favs.map(row).join('')}</ul>` : ''}${others.length ? `<p class="wl-pop-label">Others</p><ul>${others.map(row).join('')}</ul>` : ''}
      ${ui.adding ? `<form class="wl-add-form" data-wl-create><input name="name" placeholder="Watchlist Name" maxlength="${MAX_NAME}" aria-label="Watchlist Name" required><button class="btn small primary">Save</button></form>` : `<button class="btn small wl-add-btn" data-wl-adding>${icon('plus')}Add Watchlist</button>`}</div>`;
  }
  function sortMenu(l) {
    const g=group(l.id);if(!g)return '';
    const draft=ui.draftSort||g.sort;
    const options=(values,selected)=>values.map(value=>`<option ${value===selected?'selected':''}>${esc(value)}</option>`).join('');
    return `<div class="wl-pop wl-sort" role="dialog" aria-label="Sort watchlist">
      <label>Sort by<select data-wl-draft="by">${options(SORTS,draft.by)}</select></label>
      <label>Order<select data-wl-draft="dir">${options(['Ascending','Descending'],draft.dir)}</select></label>
      <button class="btn small primary" data-wl-sort-save>Save</button>
    </div>`;
  }
  function addMenu(l) {
    const q=ui.q.trim().toLowerCase(), all=l.id==='all', g=group(all?DEFAULT:l.id);
    const rows=stocks.filter(s=>!q||s.code.toLowerCase().includes(q)||s.name.toLowerCase().includes(q)).slice(0,30);
    const results=rows.map(s=>{
      const inList=l.codes.includes(s.code);
      const label=inList?`Remove ${s.code} from ${l.name}`:`Add ${s.code} to ${g?.name||l.name}`;
      return `<li>${H.logo(s)}<span class="grow"><strong>${s.code}</strong><small>${esc(s.name)} · ${MAPSInstruments.get(s.code)?.type||'Stock'}</small></span>${g?`<button class="icon-btn small ${inList?'is-on':''}" data-wl-add="${s.code}" aria-label="${esc(label)}">${icon(inList?'check':'plus')}</button>`:''}</li>`;
    }).join('');
    return `<div class="wl-pop wl-search" role="dialog" aria-label="Search Stocks">
      <div class="hub-row"><div class="wl-search-field">${icon('search')}<input id="wl-q" type="search" placeholder="Search Stocks" value="${esc(ui.q)}" aria-label="Search Stocks">${ui.q?`<button type="button" class="icon-btn small" data-wl-clear aria-label="Clear search">${icon('circle-x')}</button>`:''}</div><button type="button" class="icon-btn small" data-wl-close aria-label="Close search">${icon('x')}</button></div>
      ${results?`<ul>${results}</ul>`:`<div class="wl-search-empty">${H.empty('No results','Try a ticker or company name.','search-x')}</div>`}
    </div>`;
  }
  function panel(selectedCode=state.stock) {
    const l = active(), rows = sorted(l), g = group(l.id);
    const sortLabel = g ? (g.sort.custom && g.sort.by === 'Alphabetical' && g.id === DEFAULT ? 'Added order' : g.sort.by + (g.sort.dir === 'Descending' ? ' ↓' : ' ↑')) : 'Fixed';
    const head = `<div class="wl-bar"><button class="wl-group-btn" data-wl-menu="groups" aria-expanded="${ui.menu === 'groups'}">${esc(l.name)} <small>${l.codes.length}</small>${icon('chevron-down')}</button><div class="grow"></div>
      <button class="icon-btn small" data-wl-menu="add" aria-label="Add stock" title="Add New">${icon('plus')}</button><button class="icon-btn small" data-wl-menu="sort" aria-label="Sort: ${sortLabel}" title="Sort: ${sortLabel}" ${g?'':'disabled'}>${icon('arrow-up-down')}</button></div>`;
    const pop = ui.menu === 'groups' ? groupMenu() : ui.menu === 'sort' ? sortMenu(l) : ui.menu === 'add' ? addMenu(l) : '';
    const body = rows.length ? rows.map(s => {
      const pinned = g?.pinned.includes(s.code), chg = s.price - s.prev;
      const tags = window.MAPSMarkets?.listStockTags(s) || '';
      return `<button class="stock-row wl-row ${selectedCode === s.code ? 'active' : ''}" data-stock="${s.code}" data-wl-row="${s.code}" aria-label="Select ${s.code}, ${esc(s.name)}"><span class="stock-code">${H.logo(s)}<span><strong>${pinned ? icon('pin') : ''}<span class="wl-ticker">${s.code}</span>${tags}</strong><small class="wl-name" title="${esc(s.name)}">${esc(s.name)}</small></span></span>${H.sparkline(H.closes(s.code).slice(-20),{w:54,h:20,reference:s.prev,cls:H.tone(chg)})}<span class="wl-px"><b>${fmt(s.price)}</b><small class="${H.tone(chg)}">${H.signed(chg, 0)} (${H.signedPct(pct(s))})</small></span></button>`;
    }).join('') : `<div class="wl-empty">${icon('star')}<strong>Your Watchlist is Empty</strong><span>${l.id === 'portfolio' ? 'Holdings appear here after your first buy.' : 'Add your favorite stocks and monitor them here.'}</span>${g ? `<button class="btn small orange" data-wl-menu="add">${icon('plus')}Add Stocks</button>` : ''}</div>`;
    return `<section class="panel watchlist wl-panel"><div class="panel-header"><h2 class="panel-title">Watchlist</h2></div>${head}${pop}<div class="watch-rows" data-keep-scroll="wl-rows">${body}</div></section>`;
  }

  // Modal used by the shared stock menu and by Screener “Add to Watchlist”.
  function promptAdd(codes) {
    const list = Array.isArray(codes) ? codes : [codes], manage = list.length === 1;
    modal(manage ? `Manage ${list[0]} watchlists` : `Add ${list.length} stocks to watchlist`, `<form id="wl-prompt" class="hub-form" data-manage="${manage}"><fieldset class="hub-radios"><legend>Choose one or more watchlists</legend>${data.groups.map(g => { const all = list.every(c => g.codes.includes(c)); return `<label><input type="checkbox" name="g" value="${g.id}" ${all ? (manage ? 'checked' : 'checked disabled') : ''}> ${esc(g.name)} <small>${all ? 'in watchlist' : g.codes.length + ' stocks'}</small></label>`; }).join('')}</fieldset><div class="hub-field"><span>Or create a new watchlist</span><input type="text" name="newName" placeholder="Watchlist Name" maxlength="${MAX_NAME}"></div></form>`,
      btn('Cancel', 'close', '') + `<button class="btn primary" data-wl-prompt-save="${list.join(',')}">${manage?'Save changes':'Add'}</button>`);
  }

  // ---------- events ----------
  const rerender = () => H.rerender();
  document.addEventListener('click', e => {
    const t = e.target;
    const m = t.closest('[data-wl-menu]');
    if (m) { e.preventDefault(); ui.menu = ui.menu === m.dataset.wlMenu ? '' : m.dataset.wlMenu; ui.draftSort = null; ui.adding = false; ui.renaming = ''; rerender(); if (ui.menu === 'add') document.getElementById('wl-q')?.focus(); return; }
    const pick = t.closest('[data-wl-pick]');
    if (pick) { data.active = pick.dataset.wlPick; ui.menu = ''; save(); rerender(); return; }
    const fav = t.closest('[data-wl-fav]');
    if (fav) { const g = group(fav.dataset.wlFav); g.favorite = !g.favorite; save(); rerender(); return; }
    const rn = t.closest('[data-wl-rename]');
    if (rn) { ui.renaming = rn.dataset.wlRename; rerender(); document.querySelector('[data-wl-rename-form] input')?.select(); return; }
    const del = t.closest('[data-wl-delete]');
    if (del) { const g = group(del.dataset.wlDelete); modal('Delete watchlist?', `<p>“${esc(g.name)}” and its ${g.codes.length} stocks will be removed from this browser. Stocks in other watchlists are not affected. This cannot be undone.</p>`, btn('Cancel', 'close', '') + `<button class="btn danger" data-wl-delete-confirm="${g.id}">Delete</button>`); return; }
    const dc = t.closest('[data-wl-delete-confirm]');
    if (dc) { const g = group(dc.dataset.wlDeleteConfirm); data.groups = data.groups.filter(x => x.id !== g.id); if (data.active === g.id) data.active = DEFAULT; save(); closeModal(); rerender(); toast(`Deleted “${g.name}”.`); return; }
    if (t.closest('[data-wl-adding]')) { ui.adding = true; rerender(); document.querySelector('[data-wl-create] input')?.focus(); return; }
    if (t.closest('[data-wl-clear]')) { ui.q=''; rerender(); document.getElementById('wl-q')?.focus(); return; }
    if (t.closest('[data-wl-close]')) { ui.menu=''; rerender(); document.querySelector('[data-wl-menu="add"]')?.focus(); return; }
    const ad = t.closest('[data-wl-add]');
    if (ad) { toggle(active().id,ad.dataset.wlAdd); rerender(); document.getElementById('wl-q')?.focus(); return; }
    if (t.closest('[data-wl-sort-save]')) { const g = group(active().id); if (g && ui.draftSort) { g.sort = { by: ui.draftSort.by, dir: ui.draftSort.dir }; save(); } ui.menu = ''; ui.draftSort = null; rerender(); return; }
    const ps = t.closest('[data-wl-prompt-save]');
    if (ps) {
      const form = overlay.querySelector('#wl-prompt'), fd = new FormData(form), codes = ps.dataset.wlPromptSave.split(',');
      const ids = fd.getAll('g'), newName = String(fd.get('newName') || '').trim();
      if (newName) { const g = create(newName); if (!g) return; ids.push(g.id); }
      if (!ids.length && form.dataset.manage !== 'true') { toast('Choose a watchlist or enter a new name.'); return; }
      let added = 0, dup = 0, removed = 0; ids.forEach(id => codes.forEach(c => add(id, c) ? added++ : dup++));
      if(form.dataset.manage === 'true') data.groups.filter(g=>!ids.includes(g.id)).forEach(g=>codes.forEach(c=>{if(g.codes.includes(c)){remove(g.id,c);removed++}}));
      closeModal(); rerender(); toast(form.dataset.manage === 'true' ? (removed && !ids.length ? `${codes[0]} removed from all watchlists.` : 'Watchlists updated.') : `Added ${added} stock${added === 1 ? '' : 's'}${dup ? ` · ${dup} already listed` : ''}.`); return;
    }
    if (ui.menu && !t.closest('.wl-pop') && !t.closest('.modal')) { ui.menu = ''; ui.adding = false; ui.renaming = ''; rerender(); }
  });
  document.addEventListener('change', e => {
    const d = e.target.closest('[data-wl-draft]');
    if (d) { const g = group(active().id); ui.draftSort = ui.draftSort || { ...g.sort }; ui.draftSort[d.dataset.wlDraft] = d.value; }
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.matches('[data-wl-create]')) { e.preventDefault(); const g = create(new FormData(f).get('name')); if (g) { data.active = g.id; ui.adding = false; ui.menu = ''; rerender(); toast(`Created “${g.name}”.`); } }
    if (f.matches('[data-wl-rename-form]')) { e.preventDefault(); const g = group(f.dataset.wlRenameForm), name = String(new FormData(f).get('name')), err = validName(name, g.id); if (err) { toast(err); return; } g.name = name.trim(); ui.renaming = ''; save(); rerender(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'wl-q') return;
    ui.q = e.target.value; const pos = e.target.selectionStart; rerender();
    const q = document.getElementById('wl-q'); q?.focus(); q?.setSelectionRange(pos, pos);
  });
  function rowMenu(code, anchor) {
    const l = active(), g = group(l.id), extras = [];
    if(g)extras.push({label:g.pinned.includes(code)?'Unpin':'Pin to top',icon:g.pinned.includes(code)?'pin-off':'pin',run:()=>{togglePin(g.id,code);rerender()}});
    if(g||l.id==='all')extras.push({label:'Remove from '+l.name,icon:'trash-2',run:()=>{remove(l.id,code);rerender();toast(`${code} removed from “${l.name}”.`)}});
    extras.push({ label: 'Keystats', icon: 'gauge', run: () => keystats(code) });
    H.openMenu(code, anchor, extras);
  }
  document.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-wl-row]'); if (!row) return;
    e.preventDefault(); rowMenu(row.dataset.wlRow, { getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY }) });
  });
  // Keystats opens as a dialog over the workspace, without changing the selected stock (W08).
  function keystats(code) {
    const s = H.stockBy(code), f = window.MAPSFundamentals?.get?.(code);
    const line = (k, val) => `<div class="hub-row wl-ks"><span>${k}</span><b>${val}</b></div>`;
    modal(code + ' · Keystats', `<div class="hub-row">${H.logo(s)}<div><strong>${s.code}</strong><div class="hub-note">${esc(s.sector)}</div></div><div class="grow"></div>${H.changeCell(s)}</div>
      <h3 class="ba-sub">Valuation</h3>${line('Current PE Ratio (TTM)', fmt(s.pe, 2))}${line('Current Price to Book Value', fmt(s.pb, 2))}${line('Market Cap', esc(s.cap))}
      <h3 class="ba-sub">Profitability</h3>${line('Return on Equity (TTM)', fmt(s.roe, 2) + '%')}${line('Dividend Yield (demo)', fmt(H.rand('dy' + s.code, 0, 7), 2) + '%')}
      <h3 class="ba-sub">Trading</h3>${line('Open / High / Low', `${fmt(s.open)} / ${fmt(s.high)} / ${fmt(s.low)}`)}${line('Volume / Value', `${esc(s.volume)} / ${esc(s.value)}`)}<p class="hub-note">${f ? 'Uploaded fundamentals are available in Research.' : 'Snapshot values from the bundled sample data.'}</p>`,
      `<button class="btn" data-hub-menu="research" data-code="${code}">Open Research</button>` + btn('Close', 'close', 'primary'));
  }

  let workspaceGroup='all';
  function workspaceStrip(){
    const groups=lists().filter(list=>list.id==='all'||!list.virtual);
    const list=groups.find(group=>group.id===workspaceGroup)||groups[0];
    if(!list)return '';
    const quotes=list.codes.map(code=>stocks.find(s=>s.code===code)).filter(Boolean);
    return `<section class="wm-watch-strip" aria-label="Workspace watchlists"><div class="wm-watch-groups"><select data-wm-watch-group aria-label="Workspace watchlist">${groups.map(group=>`<option value="${esc(group.id)}" ${group.id===list.id?'selected':''}>${esc(group.name)}</option>`).join('')}</select></div><div class="wm-watch-quotes" tabindex="0" role="region" aria-label="${esc(list.name)} quotes">${quotes.map(s=>`<button type="button" data-workspace-watch-stock="${esc(s.code)}"><strong>${esc(s.code)}</strong><span data-live-px="${esc(s.code)}">${fmt(s.price)}</span><span data-live-chg="${esc(s.code)}" class="${MAPSHub.tone(pct(s))}">${MAPSHub.signedPct(pct(s))}</span></button>`).join('')||'<span class="wm-watch-empty">No stocks in this watchlist.</span>'}</div></section>`;
  }
  document.addEventListener('change',event=>{
    const select=event.target.closest('[data-wm-watch-group]');
    if(!select)return;
    workspaceGroup=select.value;
    select.closest('.wm-watch-strip').outerHTML=workspaceStrip();
    document.querySelector('[data-wm-watch-group]').focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-workspace-watch-stock]');
    if(!button)return;
    const code=button.dataset.workspaceWatchStock, left=button.parentElement.scrollLeft;
    window.MAPSWidgets.selectWatchlistStock(code);
    const next=document.querySelector(`[data-workspace-watch-stock="${CSS.escape(code)}"]`);
    if(next&&!overlay.innerHTML){next.parentElement.scrollLeft=left;next.focus({preventScroll:true})}
  });
  window.MAPSWatchlists = { DEFAULT, panel, lists, codesFor, add, remove, toggle, promptAdd, keystats, workspaceStrip };
  if (state.page === 'trading') render();
})();
