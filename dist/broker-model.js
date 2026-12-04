'use strict';
// Pure calculations shared by broker rankings, charts and daily views.
((root, factory) => {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.MAPSBrokerModel = model;
})(globalThis, () => {
  const size = (a, side, basis) => a[side + (basis === 'Volume' ? 'Lot' : 'Val')];
  function rank(rows, side, basis = 'Value', mode = 'Gross', limit = 5) {
    return rows.map(r => ({ ...r, amount: mode === 'Net' ? size(r.a, side, basis) - size(r.a, side === 'b' ? 's' : 'b', basis) : size(r.a, side, basis) }))
      .filter(r => r.amount > 0).sort((a, b) => b.amount - a.amount || a.b.code.localeCompare(b.b.code)).slice(0, limit);
  }
  function totals(entries) {
    const out = { bVal: 0, sVal: 0, bLot: 0, sLot: 0 };
    entries.forEach(a => { for (const key of Object.keys(out)) out[key] += a[key]; });
    return { ...out, nVal: out.bVal - out.sVal, nLot: out.bLot - out.sLot,
      avg: out.bLot + out.sLot ? (out.bVal + out.sVal) / ((out.bLot + out.sLot) * 100) : null };
  }
  function netPrice(value, lots) {
    return value !== 0 && lots !== 0 && Math.sign(value) === Math.sign(lots)
      ? value / (lots * 100) : null;
  }
  function sideRows(rows, side, mode, sort = { key: 'value', direction: -1 }) {
    return rows.flatMap(row => {
      const { a } = row, buy = side === 'b', sign = buy ? 1 : -1;
      const net = mode === 'Net';
      const value = net ? sign * a.nVal : a[side + 'Val'];
      const lot = net ? sign * a.nLot : a[side + 'Lot'];
      if (value <= 0) return [];
      return [{ ...row, value, lot, freq: a[side + 'Freq'],
        avg: net ? netPrice(value, lot) : a[side + 'Lot'] ? value / (lot * 100) : null }];
    }).sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      if ((x === null) !== (y === null)) return x === null ? 1 : -1;
      return (x - y) * sort.direction || (a.s || a.b).code.localeCompare((b.s || b.b).code);
    });
  }
  function brokerAction(rows) {
    const top = side => sideRows(rows, side, 'Net').slice(0, 3).reduce((sum, row) => sum + row.value, 0);
    const buy = top('b'), sell = top('s'), volume = rows.reduce((sum, { a }) => sum + a.bVal + a.sVal, 0) / 2;
    const score = volume ? (buy - sell) / volume : null;
    const label = score === null ? 'No activity' : score <= -.20 ? 'Big Dist' : score < -.05 ? 'Dist'
      : score <= .05 ? 'Neutral' : score < .20 ? 'Acc' : 'Big Acc';
    return { buy, sell, volume, score, label };
  }
  function topTransactions(rows, limit) {
    return rows.filter(row => row.a.nVal)
      .sort((a, b) => Math.abs(b.a.nVal) - Math.abs(a.a.nVal) || a.s.code.localeCompare(b.s.code))
      .slice(0, limit);
  }
  function sharedTransactions(groups) {
    const counts = new Map();
    groups.forEach(rows => rows.forEach(({ s }) => counts.set(s.code, (counts.get(s.code) || 0) + 1)));
    return groups.map(rows => rows.filter(({ s }) => counts.get(s.code) === groups.length));
  }
  function pricePosition(value, reference, last) {
    if (!Number.isFinite(last) || last <= 0 || !Number.isFinite(reference) || reference <= 0) return null;
    const change = (last - reference) / reference * 100;
    const quadrant = change === 0 ? 'At reference' : value > 0
      ? change > 0 ? 'Bought Low' : 'Underwater'
      : change > 0 ? 'Sold Low' : 'Sold High';
    return { change, quadrant };
  }
  function sankey(pairs, basis, { height = 258, gap = 17, limit = 5 } = {}) {
    const field = basis === 'Volume' ? 'lot' : 'value';
    const total = pairs.reduce((sum, pair) => sum + pair[field], 0);
    if (!total) return { buyers: [], sellers: [], flows: [], total, height };

    function group(side) {
      const totals = new Map();
      for (const pair of pairs) totals.set(pair[side], (totals.get(pair[side]) || 0) + pair[field]);
      const ordered = [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const visible = ordered.slice(0, limit);
      if (ordered.length > limit) visible.push(['Others', ordered.slice(limit).reduce((sum, entry) => sum + entry[1], 0)]);
      return new Map(visible.map(([code, amount], index) => [code, { code, amount, index }]));
    }
    const buyers = group('buyer'), sellers = group('seller');
    const scale = (height - gap * (Math.max(buyers.size, sellers.size) - 1)) / total;
    for (const nodes of [buyers, sellers]) {
      let y = (height - total * scale - gap * (nodes.size - 1)) / 2;
      for (const node of nodes.values()) {
        node.y = y;
        node.height = node.amount * scale;
        y += node.height + gap;
      }
    }
    const groups = new Map();
    for (const pair of pairs) {
      const buyer = buyers.get(pair.buyer) || buyers.get('Others');
      const seller = sellers.get(pair.seller) || sellers.get('Others');
      const key = buyer.code + ':' + seller.code;
      if (!groups.has(key)) groups.set(key, { buyer, seller, value: 0, lot: 0 });
      const aggregated = groups.get(key);
      aggregated.value += pair.value;
      aggregated.lot += pair.lot;
    }
    const offsets = new Map();
    const flows = [...groups.values()].sort((a, b) => a.buyer.index - b.buyer.index || a.seller.index - b.seller.index);
    for (const flow of flows) {
      const thickness = flow[field] * scale;
      const { buyer, seller } = flow;
      flow.from = buyer.y + (offsets.get(buyer) || 0);
      flow.to = seller.y + (offsets.get(seller) || 0);
      flow.height = thickness;
      offsets.set(buyer, flow.from - buyer.y + thickness);
      offsets.set(seller, flow.to - seller.y + thickness);
    }
    return { buyers: [...buyers.values()], sellers: [...sellers.values()], flows, total, height };
  }
  const plotY = (value, bound) => Math.sign(value) * Math.sqrt(Math.abs(value) / bound);
  function cumulative(entries, basis = 'Value') {
    let n = 0;
    return entries.map(a => (n += size(a, 'b', basis) - size(a, 's', basis)));
  }
  // Intraday is illustrative, but its last value always reconciles with the selected day's total.
  function intraday(total, count, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    let n = 0;
    return Array.from({ length: count }, (_, i) => i === count - 1 ? total : sum ? total * (n += weights[i]) / sum : 0);
  }
  return { size, rank, totals, netPrice, sideRows, brokerAction, topTransactions, sharedTransactions, pricePosition, sankey, plotY, cumulative, intraday };
});
