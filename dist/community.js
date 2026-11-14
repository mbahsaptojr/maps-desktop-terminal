'use strict';
/*
 * Stream and Chat (references: mapping-fitur-stream-desktop.md S01–S13, mapping-fitur-chat-desktop.md CH01–CH13).
 * Fully local simulation: demo accounts, posts and conversations are fictional and every
 * interaction (post, react, vote, message) stays in this browser session. Nothing is sent.
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rng, dateFmt } = H;
  const ME = { id: 'me', name: 'demo_portfolio', verified: false };
  const PEOPLE = [
    { id: 'u1', name: 'MAPS Research (demo)', verified: true }, { id: 'u2', name: 'swing_trader_id', verified: false }, { id: 'u3', name: 'value_hunter', verified: false },
    { id: 'u4', name: 'chartist_jkt', verified: false }, { id: 'u5', name: 'dividen_lover', verified: false }, { id: 'u6', name: 'IDX Disclosure Bot (demo)', verified: true }
  ];
  const person = id => id === 'me' ? ME : PEOPLE.find(p => p.id === id);
  const avatar = p => `<span class="cm-avatar" style="--hue:${H.hash(p.id) % 360}" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`;
  const nameTag = p => `<strong>${esc(p.name)}</strong>${p.verified ? `<span class="cm-verified" title="Verified account">${icon('badge-check')}</span>` : ''}`;
  const ago = d => { const m = Math.round((Date.now() - d) / 60000); return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : dateFmt(d, { day: '2-digit', month: 'short' }); };
  const REACTIONS = ['👍', '🔥', '😂', '😮', '😢'];

  // ---------- seed posts ----------
  const now = Date.now(), min = 60000;
  let seq = 100;
  const P = (o) => ({ id: 'p' + seq++, reactions: {}, myReaction: null, vote: 0, myVote: 0, comments: [], edited: false, policy: 'Everyone', ...o });
  const posts = [
    P({ cat: 'Ideas', author: 'u2', time: now - 12 * min, text: '$BBCA holding above its 20-day average after a quiet week. Watching whether volume confirms before adding. Not a recommendation — just my notes. @value_hunter what do you think about the valuation here?', reactions: { '👍': 14, '🔥': 3 }, vote: 9, comments: [{ author: 'u3', text: 'PBV still rich vs history, I would wait for a pullback.', time: now - 8 * min }] }),
    P({ cat: 'Ideas', author: 'u3', time: now - 95 * min, edited: true, text: 'Comparing $BMRI and $BBRI on ROE and PBV. Both banks look similar on returns but the market prices them differently. Long thread on what drives the gap: funding cost, loan mix, and digital adoption. The key is consistency of earnings over several cycles rather than one strong quarter, so I track five-year averages and not just TTM figures.', reactions: { '👍': 31, '😮': 2 }, vote: 18 }),
    P({ cat: 'Chart', author: 'u4', time: now - 3 * 60 * min, text: '$ANTM daily: higher lows since last month, resistance near the previous swing high. Educational chart only.', chart: 'ANTM', reactions: { '🔥': 11 }, vote: 7 }),
    P({ cat: 'Chart', author: 'u4', time: now - 26 * 60 * min, text: '$TLKM weekly structure — trend still sideways. Draw your levels before the open.', chart: 'TLKM', reactions: { '👍': 5 }, vote: 2 }),
    P({ cat: 'Reports', author: 'u6', time: now - 40 * min, text: '$ASII — Laporan Keuangan Interim Q3 (demo document)', doc: 'Laporan Keuangan', summary: 'Revenue grew modestly year on year, led by the automotive and financial services segments. Net profit margin was broadly stable. Management highlighted inventory normalisation and steady dividend capacity. (Demo summary of a fictional document.)', reactions: { '👍': 8 } }),
    P({ cat: 'Reports', author: 'u6', time: now - 5 * 60 * min, text: '$TLKM — Keterbukaan Informasi: Rencana RUPS Luar Biasa (demo document)', doc: 'Others', summary: 'The company announces an extraordinary general meeting agenda covering management changes and an update on a subsidiary restructuring. (Demo summary.)', reactions: {} }),
    P({ cat: 'Predictions', author: 'u2', time: now - 2 * 60 * min, pred: { code: 'MDKA', initial: 2300, target: 2650, days: 30 }, text: 'Target based on the measured move of the last base.', reactions: { '👍': 4 }, agree: 12, disagree: 5, myStance: 0 }),
    P({ cat: 'Predictions', author: 'u5', time: now - 20 * 60 * min, pred: { code: 'UNVR', initial: 2500, target: 2200, days: 7 }, text: 'Margin pressure not priced in yet.', reactions: {}, agree: 3, disagree: 9, myStance: 0 }),
    P({ cat: 'Polling', author: 'u5', time: now - 50 * min, text: 'Which sector will lead $IHSG next month?', poll: { choices: ['Banking', 'Energy', 'Consumer', 'Technology'], votes: [42, 27, 18, 13], ends: now + 2 * 864e5, myChoice: null }, reactions: { '😮': 2 } }),
    P({ cat: 'Polling', author: 'u3', time: now - 6 * 864e5, text: 'Do you reinvest dividends?', poll: { choices: ['Always', 'Sometimes', 'Never'], votes: [61, 29, 10], ends: now - 864e5, myChoice: null }, reactions: {} })
  ];
  function insiderPosts() {
    return (window.MAPSMarkets?.insiderRows() || []).slice(0, 6).map((r, i) => ({ id: 'ins' + i, cat: 'Insider', author: 'u6', time: r.date.getTime(), insider: r, reactions: {}, myReaction: null, vote: 0, myVote: 0, comments: [] }));
  }

  const sv = H.view('st', { main: 'Stream', cat: 'Ideas', audience: 'All', searchOpen: false, q: '', composing: false, research: null });
  let audienceLists = [], draft = { text: '', policy: 'Everyone', tool: '', poll: { choices: ['', ''], d: 1, h: 0, m: 0, forever: false }, target: { code: 'BBCA', price: 0, duration: '1 Week' }, attachments: [] };
  const openComments = new Set(), expanded = new Set();

  // ---------- rendering helpers ----------
  function richText(text, id) {
    const long = text.length > 220 && !expanded.has(id);
    const shown = long ? text.slice(0, 220).replace(/\s+\S*$/, '') + '…' : text;
    return esc(shown).replace(/\$([A-Z]{4})\b/g, (m, c) => H.stockBy(c) ? `<button class="cm-cashtag" data-hub-stock="${c}">$${c}</button>` : `<span class="cm-cashtag">$${c}</span>`).replace(/@([a-z_]+)/g, '<span class="cm-mention">@$1</span>') + (long ? ` <button class="link-btn cm-more" data-st-more="${id}">Read more</button>` : '');
  }
  function social(p) {
    const total = Object.values(p.reactions).reduce((t, x) => t + x, 0);
    return `<div class="cm-social"><div class="cm-react">${REACTIONS.map(r => `<button class="cm-emoji ${p.myReaction === r ? 'on' : ''}" data-st-react="${p.id}" data-value="${r}" aria-pressed="${p.myReaction === r}" aria-label="React ${r}">${r}${p.reactions[r] ? `<small>${p.reactions[r]}</small>` : ''}</button>`).join('')}${total ? `<span class="hub-note">${total}</span>` : ''}</div>
      <div class="hub-row"><button class="icon-btn small ${p.myVote === 1 ? 'is-on' : ''}" data-st-vote="${p.id}" data-value="1" aria-pressed="${p.myVote === 1}" aria-label="Positive">${icon('thumbs-up')}</button><span class="hub-note">${p.vote + p.myVote}</span><button class="icon-btn small ${p.myVote === -1 ? 'is-on' : ''}" data-st-vote="${p.id}" data-value="-1" aria-pressed="${p.myVote === -1}" aria-label="Negative">${icon('thumbs-down')}</button><button class="btn small" data-st-comments="${p.id}" aria-expanded="${openComments.has(p.id)}">${icon('message-circle')}${p.comments.length}</button></div></div>
      ${openComments.has(p.id) ? commentsBox(p) : p.comments[0] ? `<div class="cm-preview">${avatar(person(p.comments[0].author))}<div><b>${esc(person(p.comments[0].author).name)}</b> ${esc(p.comments[0].text)}${p.comments.length > 1 ? ` <button class="link-btn" data-st-comments="${p.id}">Lihat komentar lainnya</button>` : ''}</div></div>` : ''}`;
  }
  function commentsBox(p) {
    const can = p.policy === 'Everyone' || p.author === 'me' ? true : p.policy === 'Only you' ? false : p.policy !== 'Only people you mention';
    return `<div class="cm-comments">${p.comments.map(c => `<div class="cm-preview">${avatar(person(c.author))}<div><b>${esc(person(c.author).name)}</b> <small class="hub-note">${ago(c.time)}</small><br>${esc(c.text)}</div></div>`).join('')}${can ? `<form class="cm-comment-form" data-st-comment-form="${p.id}"><input name="text" placeholder="Write a comment" aria-label="Write a comment" maxlength="500" required><button class="btn small primary">Send</button></form>` : `<p class="hub-note">The author limited who can comment (${esc(p.policy)}).</p>`}</div>`;
  }
  function card(p) {
    const a = person(p.author);
    let body = '';
    if (p.doc) body = `<p class="cm-text">${richText(p.text, p.id)}</p><div class="cm-doc">${icon('file-text')}<span><b>${esc(p.doc)}</b><small>Source: issuer disclosure (demo) · ${dateFmt(new Date(p.time))}</small></span></div>${p.summary ? `<details class="cm-ai"><summary>${icon('sparkles')}AI Summary</summary><p>${esc(p.summary)}</p><small>AI-generated summary of a demo document. Read the original disclosure before acting.</small></details>` : ''}`;
    else if (p.pred) {
      const s = H.stockBy(p.pred.code), up = (p.pred.target - p.pred.initial) / p.pred.initial * 100, bull = up >= 0, left = Math.max(0, Math.ceil((p.time + p.pred.days * 864e5 - Date.now()) / 864e5));
      body = `<div class="cm-pred ${bull ? 'bull' : 'bear'}"><div class="hub-row"><span class="tag">${bull ? 'MY BULLISH PREDICTION' : 'MY BEARISH PREDICTION'}</span><div class="grow"></div><button class="btn small ${bull ? 'buy' : 'sell'}" data-hub-stock="${s.code}">${bull ? 'Buy' : 'Sell'}</button></div><div class="hub-row">${H.logo(s)}<div><b>${s.code}</b><div class="hub-note">${esc(s.name)}</div></div></div><dl class="mk-stats cm-pred-stats"><div><dt>Target</dt><dd>${fmt(p.pred.target)}</dd></div><div><dt>Initial price</dt><dd>${fmt(p.pred.initial)}</dd></div><div><dt>${bull ? 'Upside' : 'Downside'}</dt><dd class="${tone(up)}">${signedPct(up)}</dd></div><div><dt>Timing</dt><dd>${left ? left + ' days left' : 'Ended'}</dd></div></dl><div class="hub-row"><button class="btn small ${p.myStance === -1 ? 'primary' : ''}" data-st-stance="${p.id}" data-value="-1">Disagree · ${p.disagree + (p.myStance === -1 ? 1 : 0)}</button><button class="btn small ${p.myStance === 1 ? 'primary' : ''}" data-st-stance="${p.id}" data-value="1">Agree · ${p.agree + (p.myStance === 1 ? 1 : 0)}</button></div><p class="hub-note">Upside uses the price snapshot at publication, not the live price.</p></div>${p.text ? `<p class="cm-text">${richText(p.text, p.id)}</p>` : ''}`;
    } else if (p.poll) {
      const closed = p.poll.ends && p.poll.ends < Date.now(), total = p.poll.votes.reduce((t, x) => t + x, 0), showResult = closed || p.poll.myChoice !== null;
      body = `<span class="tag">Poll</span><p class="cm-text">${richText(p.text, p.id)}</p><div class="cm-poll">${p.poll.choices.map((c, i) => { const n = p.poll.votes[i], w = total ? n / total * 100 : 0; return showResult ? `<div class="cm-poll-result ${p.poll.myChoice === i ? 'mine' : ''}"><i style="width:${w}%"></i><span>${esc(c)}${p.poll.myChoice === i ? ' ✓' : ''}</span><b>${fmt(w, 0)}%</b></div>` : `<button class="btn cm-poll-btn" data-st-poll="${p.id}" data-value="${i}">${esc(c)}</button>`; }).join('')}</div><p class="hub-note">${fmt(total)} votes · ${closed ? 'Final results' : p.poll.ends ? 'Ends in ' + Math.ceil((p.poll.ends - Date.now()) / 36e5) + 'h' : 'No end date'}${p.poll.myChoice !== null && !closed ? ' · your vote is final' : ''}</p>`;
    } else if (p.insider) {
      const r = p.insider, s = H.stockBy(r.code);
      body = `<p class="cm-text"><button class="cm-cashtag" data-hub-stock="${s.code}">$${s.code}</button> · ${dateFmt(r.date)}</p><dl class="cm-insider"><div><dt>Investor</dt><dd>${esc(r.name)}</dd></div><div><dt>Action</dt><dd class="${r.action === 'Buy' ? 'up' : 'down'}">${r.action}</dd></div><div><dt>Shares Traded</dt><dd>${compact(r.qty)} (${fmt(r.changePct, 3)}%)</dd></div><div><dt>Current</dt><dd>${fmt(r.cur, 3)}%</dd></div><div><dt>Previous</dt><dd>${fmt(r.prev, 3)}%</dd></div><div><dt>Broker</dt><dd>${r.broker}</dd></div><div><dt>Investor Type</dt><dd>${H.hash(r.code) % 2 ? 'Domestic' : 'Foreign'}</dd></div><div><dt>Source</dt><dd>${r.source} (demo)</dd></div></dl>`;
    } else {
      body = `<p class="cm-text">${richText(p.text, p.id)}</p>${p.chart ? `<div class="cm-media">${H.lineChart([{ values: H.closes(p.chart).slice(-60), color: 'var(--orange)' }], { w: 600, h: 180, area: true, ariaLabel: p.chart + ' chart image', format: x => fmt(x) })}</div>` : ''}${p.attachments?.length ? `<div class="cm-media cm-attach">${p.attachments.map(x => `<span class="chip">${icon(x.type === 'image' ? 'image' : x.type === 'gif' ? 'film' : 'paperclip')}${esc(x.name)}</span>`).join('')}</div>` : ''}`;
    }
    return `<article class="cm-post" aria-label="Post by ${esc(a.name)}"><header class="hub-row">${avatar(a)}<div class="cm-meta">${nameTag(a)}<small>${ago(p.time)}${p.edited ? ' · Edited' : ''}${p.author === 'me' ? ' · comments: ' + esc(p.policy) : ''}</small></div></header>${body}${social(p)}</article>`;
  }

  // ---------- composer ----------
  function composer() {
    if (!sv.composing) return `<button class="cm-compose-collapsed" data-st-compose>${avatar(ME)}<span>Write a post</span>${icon('pencil')}</button>`;
    const pollValid = draft.tool !== 'poll' || draft.poll.choices.filter(c => c.trim()).length >= 2;
    const targetValid = draft.tool !== 'target' || draft.target.price > 0;
    const valid = (draft.text.trim() || draft.tool === 'target' || draft.attachments.length) && pollValid && targetValid && !(draft.tool === 'poll' && !draft.text.trim());
    const tools = [['image', 'image', 'Image'], ['attach', 'paperclip', 'Attachment'], ['emoji', 'smile', 'Emoji'], ['gif', 'film', 'GIF'], ['poll', 'chart-bar-big', 'Poll'], ['target', 'target', 'Target Price']];
    let extra = '';
    if (draft.tool === 'emoji') extra = `<div class="cm-emoji-picker"><input id="st-emoji-q" type="search" placeholder="Search Emoji" aria-label="Search emoji"><p class="hub-note">Frequent · No emoji used yet</p><div class="cm-emoji-grid">${['😀', '😂', '😍', '🤔', '😮', '😢', '😡', '👍', '👎', '🙏', '🔥', '🚀', '📈', '📉', '💰', '💎', '🐂', '🐻', '✅', '❌'].map(e => `<button data-st-insert="${e}" aria-label="Insert ${e}">${e}</button>`).join('')}</div></div>`;
    if (draft.tool === 'poll') extra = `<div class="cm-tool-box"><div class="hub-row"><b>Poll</b><div class="grow"></div><button class="icon-btn small" data-st-tool="" aria-label="Remove poll">${icon('x')}</button></div>${draft.poll.choices.map((c, i) => `<input class="cm-input" data-st-choice="${i}" value="${esc(c)}" placeholder="Choice ${i + 1}" maxlength="40" aria-label="Choice ${i + 1}">`).join('')}${draft.poll.choices.length < 4 ? `<button class="btn small" data-st-addchoice>${icon('plus')}Add a Choice</button>` : ''}<div class="hub-row cm-poll-len"><span class="hub-note">Poll Length</span>${['d', 'h', 'm'].map(k => `<label>${{ d: 'Day', h: 'Hour', m: 'Min' }[k]}<input type="number" min="0" max="${{ d: 7, h: 23, m: 59 }[k]}" data-st-polllen="${k}" value="${draft.poll[k]}" ${draft.poll.forever ? 'disabled' : ''}></label>`).join('')}<label class="chip-radio"><input type="checkbox" data-st-forever ${draft.poll.forever ? 'checked' : ''}>Forever</label></div></div>`;
    if (draft.tool === 'target') { const s = H.stockBy(draft.target.code); if (!draft.target.price) draft.target.price = s.price; const up = (draft.target.price - s.price) / s.price * 100; extra = `<div class="cm-tool-box"><div class="hub-row"><b>Target Price</b><div class="grow"></div><button class="icon-btn small" data-st-tool="" aria-label="Remove target">${icon('x')}</button></div><div class="hub-row cm-target"><label>Stock<select data-st-tcode aria-label="Stock">${stocks.map(x => `<option ${x.code === s.code ? 'selected' : ''}>${x.code}</option>`).join('')}</select></label><label>Target Price<span class="hub-row"><button class="icon-btn small" data-st-tstep="-1" aria-label="Lower target">${icon('minus')}</button><input type="number" min="1" data-st-tprice value="${draft.target.price}" aria-label="Target price"><button class="icon-btn small" data-st-tstep="1" aria-label="Raise target">${icon('plus')}</button></span></label><label>Target Price Duration<select data-st-tdur aria-label="Duration">${['1 Week', '1 Month', '3 Months', '6 Months', '1 Year'].map(x => `<option ${x === draft.target.duration ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><p class="hub-note">Initial price snapshot ${fmt(s.price)} · ${up >= 0 ? 'Bullish' : 'Bearish'} ${signedPct(up)}</p></div>`; }
    return `<section class="cm-composer"><div class="hub-row">${avatar(ME)}<div class="cm-meta">${nameTag(ME)}<label class="cm-policy">${icon('message-circle')}<select data-st-policy aria-label="Who Can Comment?">${['Everyone', 'Only people you follow', 'Only people you mention', 'Only you'].map(o => `<option ${o === draft.policy ? 'selected' : ''}>${o}</option>`).join('')}</select></label></div></div>
      <textarea id="st-text" rows="3" maxlength="2000" placeholder="What's on your mind? Use $CODE to tag a stock." aria-label="Post text">${esc(draft.text)}</textarea>${draft.attachments.length ? `<div class="cm-attach">${draft.attachments.map((x, i) => `<span class="chip">${icon(x.type === 'image' ? 'image' : x.type === 'gif' ? 'film' : 'paperclip')}${esc(x.name)}<button class="ba-chip-x" data-st-unattach="${i}" aria-label="Remove ${esc(x.name)}">${icon('x')}</button></span>`).join('')}</div>` : ''}${extra}
      <div class="cm-toolbar">${tools.map(([k, ic, l]) => `<button class="icon-btn small ${draft.tool === k ? 'is-on' : ''}" data-st-tool="${k}" aria-label="${l}" title="${l}">${icon(ic)}</button>`).join('')}<div class="grow"></div><span class="hub-note">${draft.text.length}/2000</span><button class="btn small" data-st-cancel>Cancel</button><button class="btn small primary" data-st-post ${valid ? '' : 'disabled'}>Post</button></div></section>`;
  }

  // ---------- Stream page ----------
  const RESEARCH = [['Banking outlook: margins after the rate cycle', 'MAPS Research (demo)'], ['Coal and nickel: what the price cycle means for 2027', 'MAPS Research (demo)'], ['Consumer staples: volume recovery tracker', 'MAPS Research (demo)'], ['Telco towers: tenancy and capex review', 'MAPS Research (demo)']].map(([t, a], i) => ({ id: 'r' + i, title: t, author: a, date: new Date(now - (i * 6 + 1) * 864e5) }));
  function stream() {
    const watch = sv.audience === 'Watchlist' ? new Set(audienceLists.flatMap(id => window.MAPSWatchlists?.codesFor(id) || [])) : null;
    let list = sv.cat === 'Insider' ? insiderPosts() : posts.filter(p => p.cat === sv.cat);
    const q = sv.q.trim().toLowerCase();
    if (q) list = list.filter(p => (p.text || '').toLowerCase().includes(q) || (p.insider && ('$' + p.insider.code).toLowerCase().includes(q)) || (p.pred && ('$' + p.pred.code).toLowerCase().includes(q)));
    if (watch) list = list.filter(p => [...((p.text || '').matchAll(/\$([A-Z]{4})/g))].some(m => watch.has(m[1])) || (p.pred && watch.has(p.pred.code)) || (p.insider && watch.has(p.insider.code)));
    if (sv.audience === 'Followed') list = list.filter(p => ['u1', 'u3', 'u6', 'me'].includes(p.author));
    if (sv.audience === 'People') list = list.filter(p => !person(p.author).verified);
    if (sv.audience === 'Trending') list = [...list].sort((a, b) => (Object.values(b.reactions).reduce((t, x) => t + x, 0) + b.comments.length * 3) - (Object.values(a.reactions).reduce((t, x) => t + x, 0) + a.comments.length * 3));
    else list = [...list].sort((a, b) => b.time - a.time);
    let main;
    if (sv.main === 'News') {
      const arts = (window.MAPS_NEWS_ARTICLES || []).slice(0, 12);
      main = arts.map(a => `<article class="cm-post cm-news"><div><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><small class="hub-note">${esc(a.source)} · ${window.MAPSNews?.dateLabel(a.date) || ''}</small></div>${a.image ? `<img src="${a.image}" alt="" width="120" height="68" loading="lazy">` : ''}<div class="hub-row"><button class="btn small" data-st-news>${icon('newspaper')}Open in News</button></div></article>`).join('') || H.empty('No news');
    } else if (sv.main === 'Research') {
      if (sv.research) { const r = RESEARCH.find(x => x.id === sv.research); main = `<article class="cm-post cm-snips"><button class="btn small" data-st-research="">${icon('arrow-left')}Back to Research</button><span class="tag demo">Snips · demo</span><h2>${esc(r.title)}</h2><p class="hub-note">${dateFmt(r.date)} · ${esc(r.author)}</p><p>This is a fictional research note used to demonstrate the reading view. It does not contain analyst recommendations, target prices or real company data.</p><p>Research opens in its own view so the Stream tab, category and scroll position stay as you left them.</p></article>`; }
      else main = RESEARCH.map(r => `<button class="cm-post cm-research" data-st-research="${r.id}"><span class="cm-thumb" aria-hidden="true">${icon('file-chart-column')}</span><span><b>${esc(r.title)}</b><small class="hub-note">${esc(r.author)} · ${dateFmt(r.date)}</small></span>${icon('chevron-right')}</button>`).join('');
    } else {
      main = `<div class="cm-cats"><div class="hub-chips">${['Ideas', 'Reports', 'Predictions', 'Polling', 'Insider', 'Chart'].map(c => `<button class="chip ${c === sv.cat ? 'active' : ''}" data-hub-set="st.cat" data-value="${c}">${c}</button>`).join('')}</div><label class="hub-select"><span class="sr-only">Feed source</span><select data-st-audience aria-label="Feed source">${['Trending', 'Followed', 'All', 'People', 'Watchlist'].map(a => `<option ${a === sv.audience ? 'selected' : ''}>${a}${a === 'Watchlist' && audienceLists.length ? ` (${audienceLists.length})` : ''}</option>`).join('')}</select></label></div>` + (list.map(card).join('') || H.empty('No posts match', sv.audience === 'Watchlist' ? 'No posts mention stocks in the selected watchlists.' : 'Try another category or source.', 'messages-square'));
    }
    return `<div class="hub-page cm-page">${MAPSWidgets.guideTabs()}<div class="content-page"><header class="hub-heading"><div><h1>Stream</h1><p>Community ideas, reports, predictions and research in one place.</p></div>${H.demoTag('DEMO COMMUNITY')}</header><div class="cm-stream">${composer()}
      <div class="tabs hub-tabs cm-main-tabs">${['Stream', 'News', 'Research'].map(t => `<button class="tab ${t === sv.main ? 'active' : ''}" data-hub-set="st.main" data-value="${t}">${t}</button>`).join('')}<div class="grow"></div><button class="icon-btn small ${sv.searchOpen ? 'is-on' : ''}" data-st-search aria-label="Search Stream">${icon('search')}</button></div>
      ${sv.searchOpen ? `<label class="pf-search cm-search">${icon('search')}<input id="st-q" type="search" placeholder="Search Stream" value="${esc(sv.q)}" aria-label="Search Stream"></label>` : ''}<div class="cm-feed" data-keep-scroll="cm-feed-${sv.main}">${main}</div></div></div></div>`;
  }

  // ---------- Chat ----------
  const cv = H.view('ch', { tab: 'Messages', active: null, newMsg: false, q: '', loading: false, attachOpen: false, emojiOpen: false });
  const privacy = { request: 'Everybody', group: 'People You Follow' };
  const T = (h, m) => now - h * 36e5 - m * 6e4;
  const convos = [
    { id: 'c1', with: 'u1', unread: 2, autoShare: false, draft: '', msgs: [{ from: 'u1', text: 'Welcome to MAPS Desktop chat (demo). Messages here stay in this browser.', t: T(50, 0) }, { from: 'me', text: 'Thanks! Can I share research links here?', t: T(49, 40), st: 'read' }, { from: 'u1', link: { title: 'Banking outlook: margins after the rate cycle', src: 'maps research (demo)' }, t: T(2, 10) }, { from: 'u1', text: 'New note above. Ask if anything is unclear.', t: T(2, 9) }] },
    { id: 'c2', with: 'u2', unread: 0, autoShare: false, draft: '', msgs: [{ from: 'u2', text: 'Did you see $BBCA volume today?', t: T(26, 0) }, { from: 'me', text: 'Yes, above average but no breakout yet.', t: T(25, 50), st: 'read' }, { from: 'u2', image: 'BBCA', t: T(25, 30) }] },
    { id: 'c3', with: 'u4', unread: 0, autoShare: false, draft: '', msgs: [{ from: 'me', text: 'Nice chart on ANTM 👍', t: T(80, 0), st: 'delivered' }] }
  ];
  const requests = [{ id: 'q1', with: 'u5', text: 'Hi! Saw your post about dividends, can I ask something?', t: T(5, 0), state: 'pending' }];
  const convo = id => convos.find(c => c.id === id);
  let lastOrderCount = state.orders.length;

  function chatList() {
    const q = cv.q.trim().toLowerCase();
    if (cv.newMsg) {
      const res = q ? PEOPLE.filter(p => p.name.toLowerCase().includes(q)) : [];
      return `<div class="hub-row ch-sub"><button class="icon-btn small" data-ch-newmsg aria-label="Back">${icon('arrow-left')}</button><b>New Message</b></div><label class="pf-search ch-search">${icon('search')}<input id="ch-q" type="search" placeholder="Search contact or username..." value="${esc(cv.q)}" aria-label="Search contact or username"></label><ul class="ch-list">${res.map(p => `<li><button class="ch-item" data-ch-start="${p.id}">${avatar(p)}<span class="ch-item-main">${nameTag(p)}</span></button></li>`).join('') || (q ? `<li>${H.empty('No users found')}</li>` : '')}</ul>`;
    }
    if (cv.tab === 'Requests') return `<div class="hub-row ch-sub"><button class="icon-btn small" data-hub-set="ch.tab" data-value="Messages" aria-label="Back">${icon('arrow-left')}</button><b>Message Requests</b></div><p class="hub-note ch-pad">Requests come from accounts you don't follow. They won't know you've seen the message until you accept. <button class="link-btn" data-ch-privacy>Choose who can message you</button></p><ul class="ch-list">${requests.filter(r => r.state === 'pending').map(r => { const p = person(r.with); return `<li><button class="ch-item ${cv.active === r.id ? 'active' : ''}" data-ch-open="${r.id}">${avatar(p)}<span class="ch-item-main">${nameTag(p)}<small>${esc(r.text)}</small></span><small class="hub-note">${ago(r.t)}</small></button></li>`; }).join('') || `<li>${H.empty('No requests')}</li>`}</ul>`;
    const list = convos.filter(c => !q || person(c.with).name.toLowerCase().includes(q)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0));
    const pending = requests.filter(r => r.state === 'pending').length;
    return `<label class="pf-search ch-search">${icon('search')}<input id="ch-q" type="search" placeholder="Search contact or username..." value="${esc(cv.q)}" aria-label="Search contact or username"></label><div class="hub-row ch-tabs"><button class="chip active">Messages</button><button class="chip" data-hub-set="ch.tab" data-value="Requests">Requests${pending ? ` <span class="ch-badge">${pending}</span>` : ''}</button><div class="grow"></div><button class="icon-btn small" data-ch-newmsg aria-label="New message" title="New message">${icon('square-pen')}</button><button class="icon-btn small" data-ch-privacy aria-label="Chat Privacy" title="Chat Privacy">${icon('ellipsis')}</button></div><ul class="ch-list">${list.map(c => { const p = person(c.with), last = c.msgs.at(-1); const prev = c.draft ? `<em>Draft: ${esc(c.draft)}</em>` : last ? esc(last.text || (last.image ? '📷 Image' : last.link ? '🔗 ' + last.link.title : last.doc ? '📄 ' + last.doc : last.order ? '🧾 Order shared' : '')) : ''; return `<li><button class="ch-item ${cv.active === c.id ? 'active' : ''}" data-ch-open="${c.id}">${avatar(p)}<span class="ch-item-main">${nameTag(p)}<small>${prev}</small></span><span class="ch-item-side"><small class="hub-note">${last ? ago(last.t) : ''}</small>${c.unread ? `<span class="ch-badge">${c.unread > 99 ? '99+' : c.unread}</span>` : ''}</span></button></li>`; }).join('') || `<li>${H.empty('No conversations')}</li>`}</ul>`;
  }
  function bubble(m) {
    const mine = m.from === 'me', time = new Date(m.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
    let content = esc(m.text || '').replace(/\$([A-Z]{4})\b/g, (x, c) => H.stockBy(c) ? `<button class="cm-cashtag" data-hub-stock="${c}">$${c}</button>` : x);
    if (m.image) content = `<div class="ch-img">${H.lineChart([{ values: H.closes(m.image).slice(-40), color: 'var(--orange)' }], { w: 320, h: 140, area: true, ariaLabel: 'Image: ' + m.image + ' chart' })}</div>`;
    if (m.link) content = `<div class="ch-link">${icon('link')}<span><b>${esc(m.link.title)}</b><small>${esc(m.link.src)} · link preview</small></span></div>`;
    if (m.doc) content = `<div class="ch-link">${icon('file-text')}<span><b>${esc(m.doc)}</b><small>Document · demo, not uploaded</small></span></div>`;
    if (m.order) content = `<div class="ch-link ch-order">${icon('receipt')}<span><b>${m.order.side} ${m.order.code} · ${m.order.lot} lot @ ${fmt(m.order.price)}</b><small>Auto-shared order · ${esc(m.order.status)}</small></span></div>`;
    const ticks = mine ? `<span class="ch-ticks ${m.st}" title="${m.st}">${m.st === 'failed' ? icon('circle-alert') : m.st === 'sending' ? icon('clock-3') : m.st === 'sent' ? icon('check') : icon('check-check')}</span>` : '';
    return `<div class="ch-msg ${mine ? 'out' : 'in'}"><div class="ch-bubble">${content}</div><small class="hub-note">${time} ${ticks}${m.st === 'failed' ? ` <button class="link-btn" data-ch-retry="${m.t}">Retry</button>` : ''}</small></div>`;
  }
  function room() {
    const req = requests.find(r => r.id === cv.active);
    if (req) { const p = person(req.with); return `<div class="ch-head">${avatar(p)}${nameTag(p)}</div><div class="ch-body"><div class="ch-msg in"><div class="ch-bubble">${esc(req.text)}</div></div><p class="hub-note ch-pad">${esc(p.name)} won't see that you've read this until you accept.</p></div><div class="ch-request-actions"><button class="btn danger" data-ch-req="block">Block</button><button class="btn" data-ch-req="delete">Delete</button><button class="btn primary" data-ch-req="accept">Accept</button></div>`; }
    const c = convo(cv.active);
    if (!c) return `<div class="hub-empty ch-start">${icon('send')}<strong>Let's Start Chatting!</strong><span>Select a chat on the left or start a new message.</span></div>`;
    if (cv.loading) return `<div class="ch-head"><span class="ch-skel round"></span><span class="ch-skel w120"></span></div><div class="ch-body">${[60, 40, 70, 35].map((w, i) => `<div class="ch-msg ${i % 2 ? 'out' : 'in'}"><span class="ch-skel" style="width:${w}%"></span></div>`).join('')}</div>`;
    const p = person(c.with);
    let lastDay = '';
    const hist = c.msgs.map(m => { const day = dateFmt(new Date(m.t)); const sep = day !== lastDay ? `<div class="ch-date"><span>${day}</span></div>` : ''; lastDay = day; return sep + bubble(m); }).join('') || `<p class="hub-note ch-pad">Say hi to ${esc(p.name)} 👋</p>`;
    return `<div class="ch-head">${avatar(p)}${nameTag(p)}<div class="grow"></div><button class="icon-btn" data-ch-menu aria-label="Conversation menu">${icon('ellipsis')}</button></div>${c.autoShare ? `<div class="mk-paused">${icon('share-2')}Auto-Share My Order is on for this chat. <button class="link-btn" data-ch-autoshare>Turn off</button></div>` : ''}<div class="ch-body" data-keep-scroll="ch-body" id="ch-body">${hist}</div>
      <form class="ch-composer" data-ch-send><div class="ch-pop-wrap"><button type="button" class="icon-btn small" data-ch-emoji aria-label="Emoji">${icon('smile')}</button>${cv.emojiOpen ? `<div class="ch-pop cm-emoji-grid">${['😀', '😂', '👍', '🙏', '🔥', '📈', '📉', '💰', '🤔', '✅'].map(e => `<button type="button" data-ch-insert="${e}">${e}</button>`).join('')}</div>` : ''}</div><div class="ch-pop-wrap"><button type="button" class="icon-btn small" data-ch-attach aria-label="Attachment">${icon('paperclip')}</button>${cv.attachOpen ? `<div class="ch-pop ch-attach-menu"><button type="button" data-ch-attach-kind="image">${icon('image')}Image</button><button type="button" data-ch-attach-kind="doc">${icon('file-text')}Document</button></div>` : ''}</div><input id="ch-input" name="text" placeholder="Write a message" autocomplete="off" maxlength="1000" value="${esc(c.draft)}" aria-label="Write a message"><button class="icon-btn" aria-label="Send">${icon('send-horizontal')}</button></form>`;
  }
  function chat() {
    // Auto-share: post a card for each new simulated order to chats that opted in.
    if (state.orders.length > lastOrderCount) { const fresh = state.orders.slice(0, state.orders.length - lastOrderCount); convos.filter(c => c.autoShare).forEach(c => fresh.forEach(o => c.msgs.push({ from: 'me', order: { side: o.side, code: o.code, lot: o.lot, price: o.price, status: o.status }, t: Date.now(), st: 'sent' }))); lastOrderCount = state.orders.length; }
    return `<div class="hub-page ch-page">${MAPSWidgets.guideTabs()}<div class="content-page"><header class="hub-heading"><div><h1>Chat</h1><p>Talk with other investors without leaving your trading workspace.</p></div>${H.demoTag('DEMO · LOCAL ONLY')}</header><div class="ch-layout"><aside class="panel ch-side">${chatList()}</aside><section class="panel ch-room">${room()}</section></div></div></div>`;
  }
  function scrollChat() { const b = document.getElementById('ch-body'); if (b) b.scrollTop = b.scrollHeight; }
  function send(text, extra = {}) {
    const c = convo(cv.active); if (!c) return;
    const m = { from: 'me', text, t: Date.now(), st: 'sending', ...extra };
    c.msgs.push(m); c.draft = ''; render(); scrollChat(); document.getElementById('ch-input')?.focus();
    setTimeout(() => { m.st = 'sent'; if (state.page === 'chat') { render(); scrollChat(); } }, 500);
    setTimeout(() => { m.st = 'delivered'; if (state.page === 'chat') { render(); scrollChat(); } }, 1300);
    if (c.with === 'u1') setTimeout(() => { m.st = 'read'; c.msgs.push({ from: 'u1', text: 'Got it — this is an automatic demo reply.', t: Date.now() }); if (cv.active !== c.id || state.page !== 'chat') c.unread++; if (state.page === 'chat') { render(); scrollChat(); } }, 2200);
  }

  // ---------- events ----------
  const rr = () => H.rerender();
  function addPost() {
    const p = P({ cat: draft.tool === 'poll' ? 'Polling' : draft.tool === 'target' ? 'Predictions' : 'Ideas', author: 'me', time: Date.now(), text: draft.text.trim(), policy: draft.policy, attachments: draft.attachments });
    if (draft.tool === 'poll') { const ch = draft.poll.choices.map(c => c.trim()).filter(Boolean); const ms = draft.poll.forever ? null : Date.now() + ((+draft.poll.d) * 1440 + (+draft.poll.h) * 60 + (+draft.poll.m)) * 6e4; p.poll = { choices: ch, votes: ch.map(() => 0), ends: ms, myChoice: null }; }
    if (draft.tool === 'target') { const s = H.stockBy(draft.target.code); p.pred = { code: s.code, initial: s.price, target: Number(draft.target.price), days: { '1 Week': 7, '1 Month': 30, '3 Months': 90, '6 Months': 180, '1 Year': 365 }[draft.target.duration] }; p.agree = 0; p.disagree = 0; p.myStance = 0; }
    posts.unshift(p); sv.cat = p.cat; sv.composing = false; sv.main = 'Stream';
    draft = { text: '', policy: 'Everyone', tool: '', poll: { choices: ['', ''], d: 1, h: 0, m: 0, forever: false }, target: { code: 'BBCA', price: 0, duration: '1 Week' }, attachments: [] };
    rr(); toast('Posted to the demo Stream (this browser only).');
  }
  const findPost = id => posts.find(p => p.id === id) || null;
  document.addEventListener('click', e => {
    const t = e.target, el = s => t.closest(s); let b;
    // Stream
    if (el('[data-st-compose]')) { sv.composing = true; rr(); document.getElementById('st-text')?.focus(); return; }
    if (el('[data-st-cancel]')) { sv.composing = false; rr(); return; }
    if (el('[data-st-post]')) { addPost(); return; }
    if ((b = el('[data-st-tool]'))) { const k = b.dataset.stTool; if (k === 'image' || k === 'gif' || k === 'attach') { draft.attachments.push({ type: k, name: k === 'image' ? 'chart-screenshot.png' : k === 'gif' ? 'celebrate.gif' : 'notes.pdf' }); toast('Demo attachment added. No file is uploaded.'); rr(); return; } draft.tool = draft.tool === k ? '' : k; rr(); return; }
    if ((b = el('[data-st-unattach]'))) { draft.attachments.splice(Number(b.dataset.stUnattach), 1); rr(); return; }
    if ((b = el('[data-st-insert]'))) { draft.text += b.dataset.stInsert; rr(); return; }
    if (el('[data-st-addchoice]')) { draft.poll.choices.push(''); rr(); return; }
    if ((b = el('[data-st-tstep]'))) { const s = H.stockBy(draft.target.code); const tick = s.price < 500 ? 2 : s.price < 2000 ? 5 : s.price < 5000 ? 10 : 25; draft.target.price = Math.max(tick, Number(draft.target.price) + tick * Number(b.dataset.stTstep)); rr(); return; }
    if ((b = el('[data-st-react]'))) { const p = findPost(b.dataset.stReact); if (!p) return; const r = b.dataset.value; if (p.myReaction) p.reactions[p.myReaction]--; p.myReaction = p.myReaction === r ? null : r; if (p.myReaction) p.reactions[r] = (p.reactions[r] || 0) + 1; rr(); return; }
    if ((b = el('[data-st-vote]'))) { const p = findPost(b.dataset.stVote); if (!p) return; const x = Number(b.dataset.value); p.myVote = p.myVote === x ? 0 : x; rr(); return; }
    if ((b = el('[data-st-comments]'))) { const id = b.dataset.stComments; openComments.has(id) ? openComments.delete(id) : openComments.add(id); rr(); return; }
    if ((b = el('[data-st-more]'))) { expanded.add(b.dataset.stMore); rr(); return; }
    if ((b = el('[data-st-poll]'))) { const p = findPost(b.dataset.stPoll); if (!p || p.poll.myChoice !== null) return; p.poll.myChoice = Number(b.dataset.value); p.poll.votes[p.poll.myChoice]++; rr(); return; }
    if ((b = el('[data-st-stance]'))) { const p = findPost(b.dataset.stStance); const x = Number(b.dataset.value); p.myStance = p.myStance === x ? 0 : x; rr(); return; }
    if (el('[data-st-search]')) { sv.searchOpen = !sv.searchOpen; if (!sv.searchOpen) sv.q = ''; rr(); document.getElementById('st-q')?.focus(); return; }
    if ((b = el('[data-st-research]'))) { sv.research = b.dataset.stResearch || null; rr(); return; }
    if (el('[data-st-news]')) { state.page = 'news'; render(); return; }
    if (el('[data-st-wl-apply]')) { audienceLists = [...overlay.querySelectorAll('[name=st-wl]:checked')].map(x => x.value); if (!audienceLists.length) { toast('Select at least one watchlist.'); return; } sv.audience = 'Watchlist'; closeModal(); rr(); return; }
    // Chat
    if ((b = el('[data-ch-open]'))) { cv.active = b.dataset.chOpen; const c = convo(cv.active); if (c) { c.unread = 0; cv.loading = true; setTimeout(() => { cv.loading = false; if (state.page === 'chat') { render(); scrollChat(); } }, 350); } cv.attachOpen = cv.emojiOpen = false; rr(); return; }
    if (el('[data-ch-newmsg]')) { cv.newMsg = !cv.newMsg; cv.q = ''; rr(); document.getElementById('ch-q')?.focus(); return; }
    if ((b = el('[data-ch-start]'))) { let c = convos.find(x => x.with === b.dataset.chStart); if (!c) { c = { id: 'c' + Date.now(), with: b.dataset.chStart, unread: 0, autoShare: false, draft: '', msgs: [] }; convos.push(c); } cv.active = c.id; cv.newMsg = false; cv.q = ''; rr(); document.getElementById('ch-input')?.focus(); return; }
    if (el('[data-ch-privacy]')) { modal('Chat Privacy', `<form id="ch-priv" class="hub-form"><fieldset class="hub-radios"><legend>Who can send you a message request?</legend>${['Everybody', 'Nobody'].map(o => `<label><input type="radio" name="request" value="${o}" ${privacy.request === o ? 'checked' : ''}> ${o}</label>`).join('')}<small class="hub-note">With Nobody, people you follow or have chatted with can still message you unless blocked.</small></fieldset><fieldset class="hub-radios"><legend>Who can add you to a group chat?</legend>${['Everybody', 'People You Follow', 'Nobody'].map(o => `<label><input type="radio" name="group" value="${o}" ${privacy.group === o ? 'checked' : ''}> ${o}</label>`).join('')}</fieldset></form>`, btn('Cancel', 'close', '') + '<button class="btn primary" data-ch-priv-save>Save</button>'); return; }
    if (el('[data-ch-priv-save]')) { const fd = new FormData(overlay.querySelector('#ch-priv')); privacy.request = fd.get('request'); privacy.group = fd.get('group'); closeModal(); toast('Chat privacy saved for this demo session.'); return; }
    if ((b = el('[data-ch-req]'))) { const r = requests.find(x => x.id === cv.active); if (!r) return; const k = b.dataset.chReq; if (k === 'accept') { r.state = 'accepted'; const c = { id: 'c' + Date.now(), with: r.with, unread: 0, autoShare: false, draft: '', msgs: [{ from: r.with, text: r.text, t: r.t }] }; convos.push(c); cv.active = c.id; cv.tab = 'Messages'; toast('Request accepted. It is now a normal conversation.'); } else { r.state = k; cv.active = null; toast(k === 'block' ? 'User blocked for this demo session.' : 'Request deleted.'); } rr(); return; }
    if (el('[data-ch-menu]')) { const c = convo(cv.active), p = person(c.with); modal('Conversation · ' + p.name, `<div class="ch-menu"><label class="hub-row ch-toggle"><span class="grow"><b>Auto-Share My Order</b><small class="hub-note">Posts a card with side, stock, lot, price and status whenever you place a simulated order.</small></span><input type="checkbox" data-ch-autoshare ${c.autoShare ? 'checked' : ''} aria-label="Auto-Share My Order"></label><button class="btn full" data-ch-clear>${icon('eraser')}Clear Chat</button><button class="btn full" data-ch-delete>${icon('trash-2')}Delete Chat</button><button class="btn full danger" data-ch-block>${icon('ban')}Block ${esc(p.name)}</button></div>`, btn('Close', 'close', '')); return; }
    if (el('[data-ch-autoshare]')) {
      const c = convo(cv.active); if (!c) return;
      if (c.autoShare) { c.autoShare = false; closeModal(); rr(); toast('Auto-Share My Order turned off.'); return; }
      e.preventDefault(); modal('Share your orders?', `<p>Each new simulated order (side, stock, lot, price and status) will be posted to your chat with <b>${esc(person(c.with).name)}</b>. Balances and holdings are never shared. You can turn this off at any time.</p>`, btn('Cancel', 'close', '') + '<button class="btn primary" data-ch-autoshare-ok>Turn on</button>'); return;
    }
    if (el('[data-ch-autoshare-ok]')) { const c = convo(cv.active); c.autoShare = true; lastOrderCount = state.orders.length; closeModal(); rr(); toast('Auto-Share My Order is on for this chat.'); return; }
    if (el('[data-ch-clear]')) { modal('Clear chat?', '<p>All messages in this conversation are removed from this browser. The conversation stays in your list.</p>', btn('Cancel', 'close', '') + '<button class="btn danger" data-ch-clear-ok>Clear</button>'); return; }
    if (el('[data-ch-clear-ok]')) { convo(cv.active).msgs = []; closeModal(); rr(); return; }
    if (el('[data-ch-delete]')) { modal('Delete chat?', '<p>The conversation and its history are removed from your list. This cannot be undone.</p>', btn('Cancel', 'close', '') + '<button class="btn danger" data-ch-delete-ok>Delete</button>'); return; }
    if (el('[data-ch-delete-ok]')) { const i = convos.findIndex(c => c.id === cv.active); convos.splice(i, 1); cv.active = null; closeModal(); rr(); return; }
    if (el('[data-ch-block]')) { modal('Block user?', '<p>They will no longer be able to message you or add you to groups. Existing history stays hidden in this demo.</p>', btn('Cancel', 'close', '') + '<button class="btn danger" data-ch-block-ok>Block</button>'); return; }
    if (el('[data-ch-block-ok]')) { const i = convos.findIndex(c => c.id === cv.active); convos.splice(i, 1); cv.active = null; closeModal(); rr(); toast('User blocked for this demo session.'); return; }
    if (el('[data-ch-emoji]')) { cv.emojiOpen = !cv.emojiOpen; cv.attachOpen = false; rr(); return; }
    if (el('[data-ch-attach]')) { cv.attachOpen = !cv.attachOpen; cv.emojiOpen = false; rr(); return; }
    if ((b = el('[data-ch-insert]'))) { const c = convo(cv.active); c.draft = (document.getElementById('ch-input')?.value || '') + b.dataset.chInsert; cv.emojiOpen = false; rr(); document.getElementById('ch-input')?.focus(); return; }
    if ((b = el('[data-ch-attach-kind]'))) { cv.attachOpen = false; send('', b.dataset.chAttachKind === 'image' ? { image: 'BBCA' } : { doc: 'research-notes.pdf' }); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-st-audience]')) { if (t.value.startsWith('Watchlist')) { const lists = window.MAPSWatchlists?.lists() || []; modal('Filter', `<fieldset class="hub-radios"><legend>Watchlist Selection · ${audienceLists.length} selected</legend>${lists.map(l => `<label><input type="checkbox" name="st-wl" value="${l.id}" ${audienceLists.includes(l.id) ? 'checked' : ''}> ${esc(l.name)} <small>${l.codes.length} stocks</small></label>`).join('')}</fieldset>`, btn('Cancel', 'close', '') + '<button class="btn primary" data-st-wl-apply>Apply</button>'); t.value = sv.audience; return; } sv.audience = t.value; rr(); }
    if (t.matches('[data-st-policy]')) draft.policy = t.value;
    if (t.matches('[data-st-forever]')) { draft.poll.forever = t.checked; rr(); }
    if (t.matches('[data-st-tcode]')) { draft.target.code = t.value; draft.target.price = H.stockBy(t.value).price; rr(); }
    if (t.matches('[data-st-tdur]')) draft.target.duration = t.value;
    if (t.matches('[data-st-tprice]')) { draft.target.price = Math.max(0, Number(t.value)); rr(); }
  });
  const keepFocus = (id, fn) => { const el = document.getElementById(id), pos = el?.selectionStart; fn(); const n = document.getElementById(id); n?.focus(); if (pos !== undefined && n?.setSelectionRange) n.setSelectionRange(pos, pos); };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'st-text') { draft.text = t.value; const post = document.querySelector('[data-st-post]'); const counter = document.querySelector('.cm-toolbar .hub-note'); if (counter) counter.textContent = t.value.length + '/2000'; if (post) post.disabled = !(t.value.trim() || draft.tool === 'target' || draft.attachments.length) || (draft.tool === 'poll' && draft.poll.choices.filter(c => c.trim()).length < 2); }
    if (t.matches('[data-st-choice]')) { draft.poll.choices[Number(t.dataset.stChoice)] = t.value; const post = document.querySelector('[data-st-post]'); if (post) post.disabled = !draft.text.trim() || draft.poll.choices.filter(c => c.trim()).length < 2; }
    if (t.matches('[data-st-polllen]')) draft.poll[t.dataset.stPolllen] = Math.max(0, Number(t.value) || 0);
    if (t.id === 'st-q') keepFocus('st-q', () => { sv.q = t.value; rr(); });
    if (t.id === 'ch-q') keepFocus('ch-q', () => { cv.q = t.value; rr(); });
    if (t.id === 'ch-input') { const c = convo(cv.active); if (c) c.draft = t.value; }
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.matches('[data-ch-send]')) { e.preventDefault(); const text = f.querySelector('#ch-input').value.trim(); if (text) send(text); }
    if (f.matches('[data-st-comment-form]')) { e.preventDefault(); const p = findPost(f.dataset.stCommentForm), text = new FormData(f).get('text').trim(); if (!text) return; p.comments.push({ author: 'me', text, time: Date.now() }); rr(); }
  });

  function openCashtag(code) { sv.main = 'Stream'; sv.searchOpen = true; sv.q = '$' + code; sv.cat = 'Ideas'; state.page = 'stream'; render(); }
  window.MAPSCommunity = { stream, chat, openCashtag };
})();
