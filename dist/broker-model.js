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
  function cumulative(entries, basis = 'Value') {
    let n = 0;
    return entries.map(a => (n += size(a, 'b', basis) - size(a, 's', basis)));
  }
  // Intraday is illustrative, but its last value always reconciles with the selected day's total.
  function intraday(total, count, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    let n = 0;
    return Array.from({ length: count }, (_, i) => i === count - 1 ? total : total * (n += weights[i]) / sum);
  }
  return { size, rank, totals, cumulative, intraday };
});
