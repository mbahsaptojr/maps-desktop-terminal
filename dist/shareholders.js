'use strict';
/*
 * Shareholder composition and an explorable ownership network for the Research desk.
 * Data: dist/data/shareholders.json (tools/import-shareholders.py), holders of 1% or more
 * on one snapshot date, loaded only when the "Pemegang saham" tab is opened.
 *
 * Graph model: every node is an entity. A stock is "S:CODE"; an investor is "I:index",
 * except investors that are themselves listed issuers, which become that stock's node, so
 * group structures connect (ASII holds AALI, Jardine holds ASII, …). Edges run holder → held.
 *
 * Click any node to expand its relations and click again to collapse them:
 *   stock    → its holders (≥1%) and the listed companies it owns
 *   investor → every stock it holds
 * Expansions nest to any depth. The selected node's details show beside the graph.
 * Scroll to zoom, drag the background to pan, drag nodes to move, double-click to reset.
 */
(() => {
  let data = null, pending = null, error = null, byInvestor = null, listedInv = null;
  const view = { code: null, sel: null, exp: [], zoom: 1, pan: [0, 0], pos: new Map() };
  const COLORS = { CP: '#7c83f5', ID: '#22c55e', IB: '#f5a524', MF: '#14b8a6', SC: '#ec4899', IS: '#ef4444', PF: '#f97316', FD: '#a78bfa', OT: '#94a3b8', '': '#64748b' };
  const W = 800, H = 500, PER_EXPAND = 12;
  const fmtPct = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  const compact = n => { const a = Math.abs(n); return a >= 1e12 ? (n / 1e12).toFixed(2) + ' T' : a >= 1e9 ? (n / 1e9).toFixed(2) + ' B' : a >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n.toLocaleString('en-US'); };
  const trunc = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const dateText = () => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(data.date + 'T00:00:00Z'));
  const logo = code => window.MAPSHub ? MAPSHub.logo({ code }) : '';

  function ensure() {
    if (data || pending || error) return;
    pending = fetch('data/shareholders.json').then(r => { if (!r.ok) throw Error('Data pemegang saham tidak dapat dimuat.'); return r.json(); })
      .then(d => {
        if (d.schema !== 1 || !d.stocks || !Array.isArray(d.investors)) throw Error('Format data pemegang saham tidak valid.');
        data = d; byInvestor = new Map(); listedInv = new Map();
        Object.entries(d.stocks).forEach(([code, s]) => s.rows.forEach(([i, shares, pct]) => { if (!byInvestor.has(i)) byInvestor.set(i, []); byInvestor.get(i).push({ code, shares, pct }); }));
        d.investors.forEach((v, i) => { if (v[5]) { if (!listedInv.has(v[5])) listedInv.set(v[5], []); listedInv.get(v[5]).push(i); } });
      })
      .catch(e => { error = e.message; })
      .finally(() => { pending = null; if (state.page === 'research' || state.page === 'broker' || document.querySelector('[data-sh-code]')) render(); });
  }
  const investor = i => { const a = data.investors[i]; return { i, name: a[0], type: a[1], lf: a[2], nat: a[3], dom: a[4], listed: a[5] }; };
  function holders(code) { const s = data?.stocks[code]; return s ? s.rows.map(([i, shares, pct, scripless, scrip]) => ({ ...investor(i), shares, pct, scripless, scrip })) : []; }
  // Listed companies this stock owns (the stock appears as an investor elsewhere).
  function owns(code) { const out = []; (listedInv?.get(code) || []).forEach(i => (byInvestor.get(i) || []).forEach(h => { if (h.code !== code) out.push(h); })); return out.sort((a, b) => b.pct - a.pct); }
  function composition(code) {
    const rows = holders(code), byType = {}; let foreign = 0, local = 0;
    rows.forEach(r => { byType[r.type] = (byType[r.type] || 0) + r.pct; if (r.lf === 'A') foreign += r.pct; else if (r.lf === 'L') local += r.pct; });
    const reported = rows.reduce((t, r) => t + r.pct, 0);
    return { rows, reported, rest: Math.max(0, 100 - reported), foreign, local, byType: Object.entries(byType).sort((a, b) => b[1] - a[1]) };
  }

  // ---------- entity graph ----------
  const entOf = i => data.investors[i][5] ? 'S:' + data.investors[i][5] : 'I:' + i;
  function entity(id) {
    if (id.startsWith('S:')) { const code = id.slice(2), s = data.stocks[code]; return { id, kind: 'stock', code, name: s ? s.name : code, label: code }; }
    const v = investor(Number(id.slice(2)));
    return { id, kind: 'inv', ...v, label: trunc(v.name, 18) };
  }
  // All relations of an entity, strongest first: { id, pct, dir } where dir 'in' = it holds this node.
  function relations(id) {
    const out = [];
    if (id.startsWith('S:')) {
      const code = id.slice(2);
      holders(code).forEach(h => { const e = entOf(h.i); if (e !== id) out.push({ id: e, pct: h.pct, dir: 'in' }); });
      owns(code).forEach(h => out.push({ id: 'S:' + h.code, pct: h.pct, dir: 'out' }));
    } else (byInvestor.get(Number(id.slice(2))) || []).forEach(h => out.push({ id: 'S:' + h.code, pct: h.pct, dir: 'out' }));
    const seen = new Set();
    return out.sort((a, b) => b.pct - a.pct).filter(r => !seen.has(r.id + r.dir) && seen.add(r.id + r.dir));
  }
  function graph() {
    const root = 'S:' + view.code, nodes = new Map([[root, { ...entity(root), parent: null }]]), edges = new Map();
    const shown = new Map(), exp = [root, ...view.exp];
    let changed = true;
    while (changed) {
      changed = false;
      exp.forEach(id => {
        if (shown.has(id) || !nodes.has(id)) return;
        const rels = relations(id); shown.set(id, rels.length);
        rels.slice(0, PER_EXPAND).forEach(r => {
          if (!nodes.has(r.id)) nodes.set(r.id, { ...entity(r.id), parent: id });
          const [from, to] = r.dir === 'in' ? [r.id, id] : [id, r.id];
          edges.set(from + '>' + to, { from, to, pct: r.pct });
        });
        changed = true;
      });
    }
    // Edges between nodes already on screen (e.g. a holder that also holds a shown subsidiary).
    nodes.forEach((n, id) => { if (id.startsWith('I:') || shown.has(id)) return; holders(n.code).forEach(h => { const e = entOf(h.i); if (nodes.has(e) && e !== id) edges.set(e + '>' + id, { from: e, to: id, pct: h.pct }); }); });
    return { root, nodes, edges, shown };
  }
  const radius = n => n.kind === 'stock' ? 13 : 7 + Math.min(16, Math.sqrt(n.weight || 1) * 2.4);

  // Place new nodes in a fan around their parent, pointing away from the root, then nudge apart.
  function placeNodes(g) {
    const key = id => view.code + ':' + id, P = id => view.pos.get(key(id));
    if (!P(g.root)) view.pos.set(key(g.root), [W / 2, H / 2]);
    const fresh = [], byParent = new Map();
    g.nodes.forEach((n, id) => { if (!P(id)) { fresh.push(id); if (!byParent.has(n.parent)) byParent.set(n.parent, []); byParent.get(n.parent).push(id); } });
    byParent.forEach((kids, parent) => {
      const [px, py] = P(parent) || [W / 2, H / 2], [rx, ry] = P(g.root);
      const isRoot = parent === g.root, base = isRoot ? -Math.PI / 2 : Math.atan2(py - ry, px - rx);
      const spread = isRoot ? Math.PI * 2 : Math.min(Math.PI * 1.4, .5 * kids.length + .4), dist = isRoot ? 175 : 125;
      kids.forEach((id, k) => {
        const t = isRoot ? base + spread * k / kids.length : base + (kids.length === 1 ? 0 : (k / (kids.length - 1) - .5) * spread);
        const d = dist + (kids.length > 6 ? (k % 2) * 34 : 0);
        view.pos.set(key(id), [px + Math.cos(t) * d * 1.2, py + Math.sin(t) * d * .9]);
      });
    });
    if (!fresh.length) return;
    const ids = [...g.nodes.keys()], move = new Set(fresh);
    for (let it = 0; it < 70; it++) {
      fresh.forEach(a => {
        const pa = P(a); let fx = 0, fy = 0;
        ids.forEach(b => { if (a === b) return; const pb = P(b), dx = pa[0] - pb[0], dy = pa[1] - pb[1], d = Math.hypot(dx, dy) || .1; if (d < 78) { const f = (78 - d) / d * .5; fx += dx * f; fy += dy * f; } });
        const pp = P(g.nodes.get(a).parent); if (pp) { const dx = pp[0] - pa[0], dy = pp[1] - pa[1], d = Math.hypot(dx, dy) || .1, want = g.nodes.get(a).parent === g.root ? 175 : 125; fx += dx / d * (d - want) * .08; fy += dy / d * (d - want) * .08; }
        if (move.has(a)) view.pos.set(key(a), [pa[0] + fx, pa[1] + fy]);
      });
    }
  }
  function fit(g) {
    const ps = [...g.nodes.keys()].map(id => view.pos.get(view.code + ':' + id)).filter(Boolean);
    const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 30, y1 = Math.max(...ys) + 45;
    const z = Math.max(.35, Math.min(1.15, W / (x1 - x0), H / (y1 - y0)));
    view.zoom = z; view.pan = [W / 2 - (x0 + x1) / 2 * z, H / 2 - (y0 + y1) / 2 * z];
  }

  function svgInner() {
    const g = graph(); placeNodes(g);
    const P = id => view.pos.get(view.code + ':' + id);
    g.nodes.forEach(n => { n.weight = 0; });
    g.edges.forEach(e => { const n = g.nodes.get(e.from); if (n.kind === 'inv') n.weight = Math.max(n.weight, e.pct); });
    const sel = view.sel && g.nodes.has(view.sel) ? view.sel : null;
    const line = e => {
      const a = g.nodes.get(e.from), b = g.nodes.get(e.to), [ax, ay] = P(e.from), [bx, by] = P(e.to), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
      const ex = bx - dx / d * (radius(b) + 4), ey = by - dy / d * (radius(b) + 4), hot = sel && (e.from === sel || e.to === sel);
      const own = a.kind === 'stock' && a.id !== g.root || e.from === g.root;
      return `<g class="sh-edge-g ${hot ? 'hot' : ''}"><line class="sh-edge ${own ? 'own' : ''}" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke-width="${(1 + e.pct / 14).toFixed(2)}" marker-end="url(#sh-arrow${own ? '-own' : ''})"><title>${esc(a.label)} → ${esc(b.label)} · ${fmtPct(e.pct)}</title></line>${hot || e.to === g.root || e.from === g.root ? `<text class="sh-edge-pct" x="${((ax + ex) / 2).toFixed(1)}" y="${((ay + ey) / 2 - 3).toFixed(1)}">${fmtPct(e.pct)}</text>` : ''}</g>`;
    };
    const node = n => {
      const [x, y] = P(n.id), r = radius(n), expanded = g.shown.has(n.id), total = expanded ? g.shown.get(n.id) : null;
      const more = !expanded && relations(n.id).length > 1, cls = `sh-node ${n.kind} ${n.id === g.root ? 'root' : ''} ${n.id === sel ? 'selected' : ''} ${expanded ? 'expanded' : ''}`;
      const shape = n.kind === 'stock'
        ? n.id === g.root ? `<rect x="-15" y="-15" width="30" height="30" rx="4" transform="rotate(45)"/>` : `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="6"/>`
        : `<circle r="${r.toFixed(1)}" fill="${COLORS[n.type]}"/>`;
      const badge = n.id === g.root ? '' : expanded ? `<g class="sh-badge" transform="translate(${r * .8} ${-r * .8})"><circle r="6"/><text y="3">−</text></g>` : more ? `<g class="sh-badge plus" transform="translate(${r * .8} ${-r * .8})"><circle r="6"/><text y="3">+</text></g>` : '';
      const hint = n.id === g.root ? '' : expanded ? ' · klik untuk tutup relasi' : more ? ' · klik untuk buka relasi' : '';
      const title = n.kind === 'stock' ? `${n.code} · ${n.name}${hint}` : `${n.name} · ${data.types[n.type]}${hint}`;
      return `<g class="${cls}" data-sh-node="${n.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><title>${esc(title)}</title>${shape}${n.kind === 'stock' && n.id !== g.root ? `<text class="sh-code-in" y="3.5">${esc(n.code.slice(0, 4))}</text>` : ''}${badge}<text y="${(n.id === g.root ? 30 : r + 12).toFixed(1)}" class="sh-label ${n.kind === 'stock' ? 'strong' : ''}">${esc(n.kind === 'stock' ? (n.id === g.root ? n.code : trunc(n.name.replace(/\s*Tbk\.?$/i, ''), 22)) : n.label)}</text>${total > PER_EXPAND ? `<text y="${(r + 22).toFixed(1)}" class="sh-label pct">${PER_EXPAND} dari ${total}</text>` : ''}</g>`;
    };
    const marker = (id, cls) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="${cls}"/></marker>`;
    return `<defs>${marker('sh-arrow', 'sh-arrowhead')}${marker('sh-arrow-own', 'sh-arrowhead own')}</defs><g data-sh-root transform="translate(${view.pan[0].toFixed(1)} ${view.pan[1].toFixed(1)}) scale(${view.zoom.toFixed(3)})">${[...g.edges.values()].map(line).join('')}${[...g.nodes.values()].map(node).join('')}</g>`;
  }

  // ---------- side detail ----------
  function detail(id) {
    const e = entity(id), rels = relations(id), expanded = id === 'S:' + view.code || view.exp.includes(id);
    const item = r => { const n = entity(r.id); return `<li><button data-sh-focus="${r.id}" title="Tampilkan di diagram">${n.kind === 'stock' ? logo(n.code) : `<i class="sh-dot" style="background:${COLORS[n.type]}"></i>`}<strong>${n.kind === 'stock' ? n.code : ''}</strong><span>${esc(trunc(n.name, 34))}</span><b>${fmtPct(r.pct)}</b></button></li>`; };
    const ins = rels.filter(r => r.dir === 'in'), outs = rels.filter(r => r.dir === 'out');
    const head = e.kind === 'stock'
      ? `<div class="sh-side-head">${logo(e.code)}<div><strong>${e.code}</strong><p class="tiny muted">${esc(e.name)}</p></div></div>`
      : `<div class="sh-side-head"><i class="sh-dot lg" style="background:${COLORS[e.type]}"></i><div><strong>${esc(e.name)}</strong><p class="tiny muted">${esc(data.types[e.type])} · ${e.lf === 'A' ? 'Asing' : e.lf === 'L' ? 'Lokal' : '—'}${e.dom ? ' · ' + esc(e.dom) : ''}</p></div></div>`;
    const actions = `<div class="sh-side-actions">${id !== 'S:' + view.code && rels.length ? `<button class="btn small" data-sh-toggle="${id}">${icon(expanded ? 'minus' : 'plus')}${expanded ? 'Tutup relasi' : 'Buka relasi'} (${rels.length})</button>` : ''}${e.kind === 'stock' && e.code !== view.code ? `<button class="btn small" data-sh-open="${e.code}">${icon('line-chart')}Riset ${e.code}</button>` : ''}</div>`;
    return `${head}${actions}${ins.length ? `<h4>Pemegang saham ≥1% (${ins.length})</h4><ul class="sh-holdings">${ins.slice(0, 20).map(item).join('')}</ul>` : ''}${outs.length ? `<h4>${e.kind === 'stock' ? 'Memiliki emiten lain' : 'Kepemilikan saham'} (${outs.length})</h4><ul class="sh-holdings">${outs.slice(0, 30).map(item).join('')}</ul>` : ''}`;
  }

  // ---------- panel ----------
  function panel(code, { showSource = true } = {}) {
    if (view.code !== code) { view.code = code; view.sel = null; view.exp = []; view.zoom = 1; view.pan = [0, 0]; }
    if (!data) { ensure(); return error ? `<div class="empty" role="alert"><strong>${esc(error)}</strong><button class="btn" data-sh-retry>Coba lagi</button></div>` : '<div class="empty" role="status">Memuat data pemegang saham…</div>'; }
    const c = composition(code), subs = owns(code);
    if (!c.rows.length && !subs.length) return `<div class="empty"><strong>Tidak ada pemegang saham ≥1% untuk ${code}</strong><p>Data per ${dateText()}.</p></div>`;
    const typeBar = `<div class="sh-stack" role="img" aria-label="Komposisi menurut tipe investor">${c.byType.map(([t, v]) => `<span style="width:${v}%;background:${COLORS[t]}" title="${esc(data.types[t])} ${fmtPct(v)}"></span>`).join('')}<span class="rest" style="width:${c.rest}%" title="Publik / di bawah 1% ${fmtPct(c.rest)}"></span></div>`;
    const legend = `<ul class="sh-legend">${c.byType.map(([t, v]) => `<li><i style="background:${COLORS[t]}"></i>${esc(data.types[t])}<b>${fmtPct(v)}</b></li>`).join('')}<li><i class="rest"></i>Publik / &lt;1%<b>${fmtPct(c.rest)}</b></li></ul>`;
    const stat = (k, v) => `<div><small>${k}</small><strong>${v}</strong></div>`;
    const table = `<table class="data hub-table sh-table"><thead><tr><th>Investor</th><th>Tipe</th><th>L/A</th><th class="num">Lembar</th><th class="sh-pct-col">%</th></tr></thead><tbody>${c.rows.map(r => { const id = entOf(r.i); return `<tr class="${id === view.sel ? 'selected' : ''}" data-sh-focus="${id}"><td><span class="sh-name">${esc(r.name)}</span>${r.listed === code ? '<span class="chip sh-code" title="Emiten memegang sahamnya sendiri">Treasuri</span>' : r.listed ? `<button class="chip sh-code" data-sh-open="${r.listed}" title="Buka riset ${r.listed}">${r.listed}</button>` : ''}<small>${esc(r.dom || r.nat || '—')}</small></td><td><span class="sh-type" style="--c:${COLORS[r.type]}" title="${esc(data.types[r.type])}">${r.type || '—'}</span></td><td class="${r.lf === 'A' ? 'sh-foreign' : 'sh-local'}">${r.lf === 'A' ? 'Asing' : r.lf === 'L' ? 'Lokal' : '—'}</td><td class="num" title="Scripless ${r.scripless.toLocaleString('en-US')} · Scrip ${r.scrip.toLocaleString('en-US')}">${compact(r.shares)}</td><td class="sh-pct-col"><span class="sh-bar"><i style="width:${Math.min(100, r.pct)}%;background:${COLORS[r.type]}"></i></span><b>${fmtPct(r.pct)}</b></td></tr>`; }).join('')}</tbody></table>`;
    const selId = view.sel || 'S:' + code;
    return `<div class="sh-wrap" data-sh-code="${code}">
      <section class="panel sh-network-panel"><div class="panel-header"><h2>Network kepemilikan · ${code}</h2><div class="hub-row"><span class="tiny muted">Klik node untuk buka/tutup relasi · scroll zoom · drag</span><button class="icon-btn small" data-sh-fit aria-label="Paskan diagram" title="Paskan diagram">${icon('scan')}</button><button class="icon-btn small" data-sh-reset aria-label="Reset diagram" title="Reset diagram">${icon('rotate-ccw')}</button></div></div>
        <svg class="sh-network" data-sh-svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram jaringan kepemilikan ${code}">${svgInner()}</svg>
        <ul class="sh-legend inline"><li><i class="stock"></i>Emiten (saham tercatat)</li>${Object.keys(COLORS).filter(t => t && c.byType.some(([x]) => x === t)).map(t => `<li><i style="background:${COLORS[t]}"></i>${esc(data.types[t])}</li>`).join('')}<li><i class="plus">+</i>Bisa dibuka</li></ul></section>
      <section class="panel sh-comp-panel"><div class="panel-header"><h2>Komposisi pemegang saham</h2><span class="fund-pill">${dateText()}</span></div><div class="sh-comp-body">
        <div class="sh-stats">${stat('Pemegang ≥1%', c.rows.length)}${stat('Total ≥1%', fmtPct(c.reported))}${stat('Publik / &lt;1%', fmtPct(c.rest))}${stat('Asing ≥1%', fmtPct(c.foreign))}</div>
        ${typeBar}${legend}<div class="sh-side" data-keep-scroll="sh-side-${selId}">${detail(selId)}</div></div></section>
      <section class="panel sh-table-panel"><div class="panel-header"><h2>Pemegang saham (≥1%)</h2><span class="tiny muted">${c.rows.length} pemegang · klik baris untuk menyorot di diagram</span></div><div class="table-wrap">${table}</div>
        ${showSource ? `<p class="fund-source">${esc(data.sourceFile)} · per ${dateText()} · ${esc(data.notes[0])}</p>` : ''}</section></div>`;
  }

  // ---------- interaction ----------
  const svgEl = () => document.querySelector('[data-sh-svg]');
  const redraw = () => { const s = svgEl(); if (s && view.code) s.innerHTML = svgInner(); };
  const toSvg = (s, e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  // Keep only expansions still reachable from the root after a collapse.
  function prune() {
    let keep = [], changed = true;
    while (changed) { changed = false; const saved = view.exp; view.exp = keep; const g = graph(); view.exp = saved; saved.forEach(id => { if (!keep.includes(id) && g.nodes.has(id)) { keep.push(id); changed = true; } }); }
    view.exp = keep;
  }
  function toggle(id) {
    if (id === 'S:' + view.code) { view.sel = id; return; }
    if (view.exp.includes(id)) { view.exp = view.exp.filter(x => x !== id); prune(); }
    else if (relations(id).length) view.exp.push(id);
    view.sel = id;
    const g = graph(); placeNodes(g); fit(g);
  }
  // Show an entity in the diagram: expand its parent path if needed, then select it.
  function focus(id) {
    const g = graph();
    if (!g.nodes.has(id)) { const near = [...g.nodes.keys()].find(n => relations(n).some(r => r.id === id)); if (near && !view.exp.includes(near)) view.exp.push(near); else if (!near) { view.exp.push(id); } }
    view.sel = id; const g2 = graph(); placeNodes(g2); fit(g2);
  }
  let drag = null;
  document.addEventListener('click', e => {
    if (drag?.moved) return;
    const open = e.target.closest('[data-sh-open]');
    if (open) { e.preventDefault(); window.MAPSFundamentals?.openResearch(open.dataset.shOpen, 'Pemegang saham'); return; }
    const n = e.target.closest('[data-sh-node]'); if (n) { toggle(n.dataset.shNode); render(); return; }
    const t = e.target.closest('[data-sh-toggle]'); if (t) { toggle(t.dataset.shToggle); render(); return; }
    const f = e.target.closest('[data-sh-focus]'); if (f) { focus(f.dataset.shFocus); render(); return; }
    if (e.target.closest('[data-sh-fit]')) { const g = graph(); placeNodes(g); fit(g); redraw(); return; }
    if (e.target.closest('[data-sh-reset]')) { reset(); render(); return; }
    if (e.target.closest('[data-sh-retry]')) { error = null; ensure(); render(); }
  });
  function reset() { view.exp = []; view.sel = null; view.zoom = 1; view.pan = [0, 0]; [...view.pos.keys()].filter(k => k.startsWith(view.code + ':')).forEach(k => view.pos.delete(k)); }
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest('[data-sh-svg]'); if (!s || e.button !== 0) return;
    const g = e.target.closest('[data-sh-node]'), [x, y] = toSvg(s, e);
    drag = { s, id: g?.dataset.shNode, x, y, pan: [...view.pan], moved: false };
    if (drag.id) [drag.ox, drag.oy] = view.pos.get(view.code + ':' + drag.id) || [0, 0];
    drag.pointer = e.pointerId;
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const [x, y] = toSvg(drag.s, e), dx = x - drag.x, dy = y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) drag.s.setPointerCapture?.(drag.pointer);
    drag.moved = true;
    if (drag.id) view.pos.set(view.code + ':' + drag.id, [drag.ox + dx / view.zoom, drag.oy + dy / view.zoom]);
    else view.pan = [drag.pan[0] + dx, drag.pan[1] + dy];
    redraw();
  });
  document.addEventListener('pointerup', () => { if (drag) setTimeout(() => { drag = null; }, 0); });
  document.addEventListener('wheel', e => {
    const s = e.target.closest('[data-sh-svg]'); if (!s) return;
    e.preventDefault();
    const [x, y] = toSvg(s, e), z = Math.min(3, Math.max(.3, view.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    view.pan = [x - (x - view.pan[0]) * z / view.zoom, y - (y - view.pan[1]) * z / view.zoom]; view.zoom = z; redraw();
  }, { passive: false });
  document.addEventListener('dblclick', e => { if (!e.target.closest('[data-sh-svg]') || e.target.closest('[data-sh-node]')) return; reset(); render(); });

  window.MAPSShareholders = { panel, ensure, composition: code => data ? composition(code) : null, owns: code => data ? owns(code) : [], loaded: () => !!data, status: () => ({loading:!!pending,error,date:data?.date||null}), colors: COLORS, relations: id => data ? relations(id) : [] };
})();
