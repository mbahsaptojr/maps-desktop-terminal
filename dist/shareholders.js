'use strict';
/*
 * Shareholder composition and ownership network for the Research desk.
 * Data: dist/data/shareholders.json (tools/import-shareholders.py), holders of 1% or more
 * on one snapshot date, loaded only when the "Pemegang saham" tab is opened.
 *
 * Network: the stock sits in the centre; holders ring around it (size and line weight
 * follow ownership). When a holder is itself a listed issuer, its ticker is shown and the
 * node opens that stock. Listed companies the stock owns are drawn below with arrows.
 * Clicking a holder fans out its other holdings. Scroll to zoom, drag background to pan,
 * drag nodes to rearrange; double-click resets.
 */
(() => {
  let data = null, pending = null, error = null, byInvestor = null, listedInv = null;
  const view = { code: null, sel: null, zoom: 1, pan: [0, 0], pos: new Map() };
  const COLORS = { CP: '#7c83f5', ID: '#22c55e', IB: '#f5a524', MF: '#14b8a6', SC: '#ec4899', IS: '#ef4444', PF: '#f97316', FD: '#a78bfa', OT: '#94a3b8', '': '#64748b' };
  const W = 800, H = 500, CX = 400, CY = 235;
  const fmtPct = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  const compact = n => { const a = Math.abs(n); return a >= 1e12 ? (n / 1e12).toFixed(2) + ' T' : a >= 1e9 ? (n / 1e9).toFixed(2) + ' B' : a >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n.toLocaleString('en-US'); };
  const trunc = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const dateText = () => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(data.date + 'T00:00:00Z'));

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

  // ---------- network layout ----------
  const radius = pct => 6 + Math.sqrt(pct) * 2.6;
  function layout(code) {
    const hs = holders(code).slice(0, 16), subs = owns(code).slice(0, 8), nodes = [], edges = [];
    nodes.push({ id: 'c', kind: 'center', code, x: CX, y: CY, r: 18, label: code });
    // Holders on the upper arc when the stock owns other listed companies, otherwise all around.
    const [a0, a1] = subs.length ? [160, 380] : [-90, 270];
    hs.forEach((h, k) => {
      const t = hs.length === 1 ? (a0 + a1) / 2 : a0 + (a1 - a0) * (subs.length ? k / (hs.length - 1) : k / hs.length);
      const rr = 150 + (k % 2) * 26, rad = t * Math.PI / 180;
      nodes.push({ id: 'h' + h.i, kind: 'holder', inv: h, x: CX + Math.cos(rad) * rr * 1.25, y: CY + Math.sin(rad) * rr * .92, r: radius(h.pct), label: h.listed === code ? 'Saham treasuri' : h.listed || trunc(h.name, 20), pct: h.pct });
      edges.push({ from: 'h' + h.i, to: 'c', w: 1 + h.pct / 10, pct: h.pct });
    });
    subs.forEach((s, k) => {
      const t = subs.length === 1 ? 90 : 35 + 110 * k / (subs.length - 1), rad = t * Math.PI / 180;
      nodes.push({ id: 's' + s.code + k, kind: 'sub', code: s.code, x: CX + Math.cos(rad) * 215, y: CY + Math.sin(rad) * 190, r: radius(s.pct) * .9, label: s.code, pct: s.pct });
      edges.push({ from: 'c', to: 's' + s.code + k, w: 1 + s.pct / 25, pct: s.pct, arrow: true });
    });
    const sel = view.sel !== null && nodes.find(n => n.inv?.i === view.sel);
    if (sel) {
      const other = (byInvestor.get(view.sel) || []).filter(h => h.code !== code).sort((a, b) => b.pct - a.pct).slice(0, 8);
      const base = Math.atan2(sel.y - CY, sel.x - CX);
      other.forEach((h, k) => {
        const t = base + (other.length === 1 ? 0 : (k / (other.length - 1) - .5) * 2.6), d = 100 + (k % 2) * 30;
        const x = Math.min(W - 24, Math.max(24, sel.x + Math.cos(t) * d)), y = Math.min(H - 30, Math.max(14, sel.y + Math.sin(t) * d * .85));
        nodes.push({ id: 'o' + h.code, kind: 'other', code: h.code, x, y, r: 5 + Math.sqrt(h.pct) * 1.6, label: h.code, pct: h.pct });
        edges.push({ from: sel.id, to: 'o' + h.code, w: .8 + h.pct / 14, pct: h.pct, faint: true });
      });
    }
    nodes.forEach(n => { if (n.kind !== 'center') { n.x = Math.min(W - 30, Math.max(30, n.x)); n.y = Math.min(H - 34, Math.max(16, n.y)); } const p = view.pos.get(code + ':' + n.id); if (p) { n.x = p[0]; n.y = p[1]; } });
    return { nodes, edges };
  }
  function svgInner(code) {
    const { nodes, edges } = layout(code), at = id => nodes.find(n => n.id === id);
    const line = e => { const a = at(e.from), b = at(e.to); if (!a || !b) return ''; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ex = b.x - dx / d * (b.r + 3), ey = b.y - dy / d * (b.r + 3);
      return `<line class="sh-edge ${e.faint ? 'faint' : ''} ${e.arrow ? 'own' : ''}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke-width="${e.w.toFixed(2)}"${e.arrow ? ' marker-end="url(#sh-arrow)"' : ''}><title>${fmtPct(e.pct)}</title></line>`; };
    const node = n => {
      if (n.kind === 'center') return `<g class="sh-node center" data-sh-node="c" transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})"><rect x="-15" y="-15" width="30" height="30" rx="4" transform="rotate(45)"/><text y="36" class="sh-label strong">${n.label}</text></g>`;
      const color = n.kind === 'holder' ? COLORS[n.inv.type] : 'var(--orange)', listed = n.kind !== 'holder' || (n.inv.listed && n.inv.listed !== view.code);
      const title = n.kind === 'holder' ? `${n.inv.name} · ${data.types[n.inv.type]} · ${fmtPct(n.pct)}` : `${n.code} · ${fmtPct(n.pct)}${n.kind === 'sub' ? ' dimiliki ' + view.code : ''}`;
      const open = listed ? ` data-sh-open="${n.kind === 'holder' ? n.inv.listed : n.code}"` : '';
      return `<g class="sh-node ${n.kind} ${listed ? 'listed' : ''} ${n.inv && n.inv.i === view.sel ? 'selected' : ''}" data-sh-node="${n.id}"${n.inv ? ` data-sh-inv="${n.inv.i}"` : ''}${open} transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})"><title>${esc(title)}</title><circle r="${n.r.toFixed(1)}" fill="${color}"/><text y="${(n.r + 12).toFixed(1)}" class="sh-label ${listed ? 'strong' : ''}">${esc(n.label)}</text>${n.kind === 'other' || n.kind === 'sub' ? `<text y="${(n.r + 22).toFixed(1)}" class="sh-label pct">${fmtPct(n.pct)}</text>` : ''}</g>`;
    };
    return `<defs><marker id="sh-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="sh-arrowhead"/></marker></defs><g data-sh-root transform="translate(${view.pan[0]} ${view.pan[1]}) scale(${view.zoom})">${edges.map(line).join('')}${nodes.map(node).join('')}</g>`;
  }

  // ---------- panel ----------
  function panel(code) {
    if (view.code !== code) { view.code = code; view.sel = null; view.zoom = 1; view.pan = [0, 0]; }
    if (!data) { ensure(); return error ? `<div class="empty" role="alert"><strong>${esc(error)}</strong><button class="btn" data-sh-retry>Coba lagi</button></div>` : '<div class="empty" role="status">Memuat data pemegang saham…</div>'; }
    const c = composition(code), subs = owns(code);
    if (!c.rows.length && !subs.length) return `<div class="empty"><strong>Tidak ada pemegang saham ≥1% untuk ${code}</strong><p>Data per ${dateText()}.</p></div>`;
    const sel = view.sel !== null ? c.rows.find(r => r.i === view.sel) : null;
    const others = sel ? (byInvestor.get(sel.i) || []).filter(h => h.code !== code).sort((a, b) => b.pct - a.pct) : [];
    const typeBar = `<div class="sh-stack" role="img" aria-label="Komposisi menurut tipe investor">${c.byType.map(([t, v]) => `<span style="width:${v}%;background:${COLORS[t]}" title="${esc(data.types[t])} ${fmtPct(v)}"></span>`).join('')}<span class="rest" style="width:${c.rest}%" title="Publik / di bawah 1% ${fmtPct(c.rest)}"></span></div>`;
    const legend = `<ul class="sh-legend">${c.byType.map(([t, v]) => `<li><i style="background:${COLORS[t]}"></i>${esc(data.types[t])}<b>${fmtPct(v)}</b></li>`).join('')}<li><i class="rest"></i>Publik / &lt;1%<b>${fmtPct(c.rest)}</b></li></ul>`;
    const stat = (k, v) => `<div><small>${k}</small><strong>${v}</strong></div>`;
    const table = `<table class="data hub-table sh-table"><thead><tr><th>Investor</th><th>Tipe</th><th>L/A</th><th class="num">Lembar</th><th class="sh-pct-col">%</th></tr></thead><tbody>${c.rows.map(r => `<tr class="${r.i === view.sel ? 'selected' : ''}" data-sh-row="${r.i}"><td><button class="sh-name" data-sh-select="${r.i}">${esc(r.name)}</button>${r.listed === code ? '<span class="chip sh-code" title="Emiten memegang sahamnya sendiri">Treasuri</span>' : r.listed ? `<button class="chip sh-code" data-sh-open="${r.listed}" title="Buka ${r.listed}">${r.listed}</button>` : ''}<small>${esc(r.dom || r.nat || '—')}</small></td><td><span class="sh-type" style="--c:${COLORS[r.type]}" title="${esc(data.types[r.type])}">${r.type || '—'}</span></td><td class="${r.lf === 'A' ? 'sh-foreign' : 'sh-local'}">${r.lf === 'A' ? 'Asing' : r.lf === 'L' ? 'Lokal' : '—'}</td><td class="num" title="Scripless ${r.scripless.toLocaleString('en-US')} · Scrip ${r.scrip.toLocaleString('en-US')}">${compact(r.shares)}</td><td class="sh-pct-col"><span class="sh-bar"><i style="width:${Math.min(100, r.pct)}%;background:${COLORS[r.type]}"></i></span><b>${fmtPct(r.pct)}</b></td></tr>`).join('')}</tbody></table>`;
    const side = sel
      ? `<div class="sh-side-head"><strong>${esc(sel.name)}</strong><button class="icon-btn small" data-sh-select="${sel.i}" aria-label="Tutup detail investor">${icon('x')}</button></div><p class="tiny muted">${esc(data.types[sel.type])} · ${sel.lf === 'A' ? 'Asing' : 'Lokal'}${sel.dom ? ' · ' + esc(sel.dom) : ''} · ${fmtPct(sel.pct)} di ${code}</p><h4>Juga memiliki (${others.length})</h4>${others.length ? `<ul class="sh-holdings">${others.slice(0, 30).map(h => `<li><button data-sh-open="${h.code}">${window.MAPSHub ? MAPSHub.logo({ code: h.code }) : ''}<strong>${h.code}</strong><span>${esc(trunc(data.stocks[h.code].name, 34))}</span><b>${fmtPct(h.pct)}</b></button></li>`).join('')}</ul>` : '<p class="tiny muted">Tidak ada kepemilikan ≥1% lain.</p>'}`
      : `${subs.length ? `<h4>${code} memiliki emiten lain</h4><ul class="sh-holdings">${subs.map(h => `<li><button data-sh-open="${h.code}">${window.MAPSHub ? MAPSHub.logo({ code: h.code }) : ''}<strong>${h.code}</strong><span>${esc(trunc(data.stocks[h.code].name, 34))}</span><b>${fmtPct(h.pct)}</b></button></li>`).join('')}</ul>` : ''}<p class="tiny muted">Klik pemegang saham di diagram atau tabel untuk melihat kepemilikan lainnya.</p>`;
    return `<div class="sh-wrap" data-sh-code="${code}">
      <section class="panel sh-network-panel"><div class="panel-header"><h2>Network kepemilikan · ${code}</h2><span class="tiny muted">Scroll zoom · drag node · klik dua kali reset</span></div>
        <svg class="sh-network" data-sh-svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram jaringan pemegang saham ${code}">${svgInner(code)}</svg>
        <ul class="sh-legend inline">${c.byType.map(([t]) => `<li><i style="background:${COLORS[t]}"></i>${esc(data.types[t])}</li>`).join('')}${subs.length || c.rows.some(r => r.listed) ? '<li><i class="listed"></i>Emiten tercatat (klik untuk buka)</li>' : ''}</ul></section>
      <section class="panel sh-comp-panel"><div class="panel-header"><h2>Komposisi pemegang saham</h2><span class="fund-pill">${dateText()}</span></div><div class="sh-comp-body">
        <div class="sh-stats">${stat('Pemegang ≥1%', c.rows.length)}${stat('Total ≥1%', fmtPct(c.reported))}${stat('Publik / &lt;1%', fmtPct(c.rest))}${stat('Asing ≥1%', fmtPct(c.foreign))}</div>
        ${typeBar}${legend}<div class="sh-side">${side}</div></div></section>
      <section class="panel sh-table-panel"><div class="panel-header"><h2>Pemegang saham (≥1%)</h2><span class="tiny muted">${c.rows.length} pemegang</span></div><div class="table-wrap">${table}</div>
        <p class="fund-source">${esc(data.sourceFile)} · per ${dateText()} · ${esc(data.notes[0])}</p></section></div>`;
  }

  // ---------- interaction ----------
  const svgEl = () => document.querySelector('[data-sh-svg]');
  const redraw = () => { const s = svgEl(); if (s && view.code) s.innerHTML = svgInner(view.code); };
  const toSvg = (s, e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  let drag = null;
  document.addEventListener('click', e => {
    if (drag?.moved) return;
    const open = e.target.closest('[data-sh-open]');
    if (open) { e.preventDefault(); window.MAPSFundamentals?.openResearch(open.dataset.shOpen, 'Pemegang saham'); return; }
    const pick = e.target.closest('[data-sh-select],[data-sh-inv]');
    if (pick) { const i = Number(pick.dataset.shSelect ?? pick.dataset.shInv); view.sel = view.sel === i ? null : i; render(); return; }
    if (e.target.closest('[data-sh-retry]')) { error = null; ensure(); render(); }
  });
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest('[data-sh-svg]'); if (!s || e.button !== 0) return;
    const g = e.target.closest('[data-sh-node]'), [x, y] = toSvg(s, e);
    drag = { s, id: g?.dataset.shNode, x, y, pan: [...view.pan], moved: false };
    if (drag.id) { const n = layout(view.code).nodes.find(n => n.id === drag.id); drag.ox = n.x; drag.oy = n.y; }
    s.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const [x, y] = toSvg(drag.s, e), dx = x - drag.x, dy = y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    if (drag.id) view.pos.set(view.code + ':' + drag.id, [drag.ox + dx / view.zoom, drag.oy + dy / view.zoom]);
    else view.pan = [drag.pan[0] + dx, drag.pan[1] + dy];
    redraw();
  });
  document.addEventListener('pointerup', () => { if (drag) setTimeout(() => { drag = null; }, 0); });
  document.addEventListener('wheel', e => {
    const s = e.target.closest('[data-sh-svg]'); if (!s) return;
    e.preventDefault();
    const [x, y] = toSvg(s, e), z = Math.min(3, Math.max(.5, view.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    view.pan = [x - (x - view.pan[0]) * z / view.zoom, y - (y - view.pan[1]) * z / view.zoom]; view.zoom = z; redraw();
  }, { passive: false });
  document.addEventListener('dblclick', e => {
    if (!e.target.closest('[data-sh-svg]')) return;
    view.zoom = 1; view.pan = [0, 0]; [...view.pos.keys()].filter(k => k.startsWith(view.code + ':')).forEach(k => view.pos.delete(k)); redraw();
  });

  window.MAPSShareholders = { panel, ensure, composition: code => data ? composition(code) : null, owns: code => data ? owns(code) : [], loaded: () => !!data, colors: COLORS };
})();
