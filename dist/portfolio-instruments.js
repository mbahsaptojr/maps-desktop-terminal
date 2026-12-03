'use strict';
(() => {
  const etfCode = 'XCEG';
  const legacyEtfCode = 'GOLD-ETF';
  const demo = [
    { code: 'INTP-R', name: 'Indocement Tunggal Prakarsa Rights', type: 'Right Issue', underlying: 'INTP', price: 300, prev: 280, lot: 50, avg: 260, exercisePrice: 5000, ratio: 1, recording: '06 Nov 2026', trading: '09–17 Nov 2026', exercise: '09–18 Nov 2026' },
    { code: 'GOTO-W', name: 'GoTo Gojek Tokopedia Warrant', type: 'Warrant', underlying: 'GOTO', price: 12, prev: 11, lot: 80, avg: 8, exercisePrice: 50, ratio: 1, trading: '02 Nov 2026–25 Feb 2027', exercise: '09 Nov 2026–26 Feb 2027' },
    { code: etfCode, name: 'ETF', type: 'ETF', price: 108, prev: 107, lot: 2000, avg: 105 }
  ];
  const byCode = new Map(demo.map(product => [product.code, product]));
  const get = code => byCode.get(code);
  const exerciseTime = '12 Nov 2026 · 10:30 WIB';
  const isProcessing = item => item.status === 'Process';
  const afterCutoff = item => item.sessionKey === 'afternoon';
  const reservedCash = account => (account.exercises || []).filter(isProcessing).reduce((sum, item) => sum + item.amount, 0);
  const reservedLots = (account, code) => (account.exercises || []).filter(item => isProcessing(item) && item.code === code).reduce((sum, item) => sum + item.quantity / 100, 0);
  const isEtf = code => code === etfCode;
  const normalizeCode = code => code === legacyEtfCode ? etfCode : code;
  const normalizeCodes = codes => [...new Set(codes.map(normalizeCode))];

  function migrateEtfAccount(account) {
    // Each legacy basket represents 100,000 units. Preserve historical cash and cost basis.
    const unitsPerBasket = 100000;
    const lotsPerBasket = unitsPerBasket / 100;
    const holdings = account.holdings?.map(row => row.code === legacyEtfCode
      ? { ...row, code: etfCode, lot: row.lot * lotsPerBasket, avg: row.avg / unitsPerBasket }
      : row);
    const convertTrade = row => {
      if (row.code !== legacyEtfCode) return row;
      const { basket, ...trade } = row;
      return { ...trade, code: etfCode, price: row.price / unitsPerBasket, lot: row.lot * lotsPerBasket };
    };
    const orders = account.orders?.map(row => row.code === legacyEtfCode
      ? { ...convertTrade(row), filled: row.filled * lotsPerBasket }
      : row);
    return { ...account, holdings, orders, executions: account.executions?.map(convertTrade) };
  }
  const tag = code => get(code) ? `<span class="instrument-tag">${get(code).type}</span>` : '';
  const initialHoldings = () => demo.map(({ code, lot, avg }) => ({ code, lot, avg }));
  const quotes = () => demo.map(({ code, name, type, price, prev }) => ({
    code, name, sector: type, price, prev, open: prev, high: price, low: prev, volume: '—', value: '—',
    pe: null, pb: null, roe: null, cap: '—', valueRaw: null, volumeRaw: null, source: 'Instrument demo'
  }));
  const button = (label, action, value, tone = '', disabled = false) => `<button type="button" class="btn ${tone}" data-instrument-action="${action}" data-value="${esc(value)}"${disabled ? ' disabled' : ''}>${label}</button>`;
  const amountText = (amount, quantityLabel) => `${fmt(amount)} ${quantityLabel}`;
  const details = fields => `<div class="modal-details instrument-details">${fields.map(([label, value]) => detailLine(label, value)).join('')}</div>`;

  function positionFields(product) {
    return [
      ['Underlying stock', product.underlying],
      ...(product.recording ? [['Recording date', product.recording]] : []),
      ['Trading period', product.trading], ['Exercise period', product.exercise],
      ['Exercise ratio', `1 ${product.type === 'Warrant' ? 'warrant' : 'right'} : ${product.ratio} share`],
      ['Exercise price / share', money(product.exercisePrice)],
      ['Available to exercise', amountText(availableExerciseUnits(product.code), 'units')]
    ];
  }

  function availableExerciseUnits(code) {
    return Math.round(available(code) * 100);
  }

  function affordableExerciseUnits(product) {
    return Math.floor(buyingPower() / (product.exercisePrice * product.ratio));
  }

  function exerciseQuantityError(code, quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return 'Enter a whole number of units greater than zero.';
    const units = availableExerciseUnits(code);
    if (quantity > units) return `Only ${fmt(units)} units of ${code} are available to exercise.`;
    const affordable = affordableExerciseUnits(get(code));
    if (quantity > affordable) return `Insufficient available cash. You can exercise up to ${fmt(affordable)} units.`;
    return '';
  }

  function openExercise(code, quantity = '') {
    const product = get(code);
    const capacity = Math.min(availableExerciseUnits(code), affordableExerciseUnits(product));
    portfolioDrawer(`Exercise ${code}`, `
      <div class="ma-detail-intro"><h3>${esc(product.name)}</h3></div>
      ${details(positionFields(product))}
      <div class="instrument-quantity"><div class="form-field"><label for="instrument-exercise-qty">Quantity to exercise (units)</label><input id="instrument-exercise-qty" type="number" min="1" max="${capacity}" step="1" value="${esc(quantity)}" placeholder="Enter quantity" aria-describedby="instrument-exercise-error"></div>${button('Max', 'exercise-max', code, '', !capacity)}</div>
      <p id="instrument-exercise-error" class="instrument-error" role="alert"></p>
      ${details([['Estimated shares received', '<strong data-instrument-shares>—</strong>'], ['Exercise amount', '<strong data-instrument-total>—</strong>'], ['Available cash', money(buyingPower())], ['Processing', 'Same business day']])}
      <div class="notice">Cutoff is 12:00 WIB. Requests submitted after cutoff are processed on the next business day. On the final day, submissions close at cutoff.</div>`,
      button('Back', 'position', code) + button('Review exercise', 'exercise-review', code, 'primary', true));
    updateExercise(code);
    document.querySelector('#instrument-exercise-qty')?.focus();
  }

  function updateExercise(code) {
    const field = overlay.querySelector('#instrument-exercise-qty');
    const quantity = field.valueAsNumber;
    const hasInput = field.value !== '' || field.validity.badInput;
    const error = hasInput ? exerciseQuantityError(code, quantity) : '';
    const valid = hasInput && !error;
    const shares = quantity * get(code).ratio;
    const errorElement = overlay.querySelector('#instrument-exercise-error');
    if (errorElement.textContent !== error) errorElement.textContent = error;
    field.setAttribute('aria-invalid', String(!!error));
    overlay.querySelector('[data-instrument-shares]').textContent = valid ? fmt(shares) : '—';
    overlay.querySelector('[data-instrument-total]').textContent = valid ? money(shares * get(code).exercisePrice) : '—';
    overlay.querySelector('[data-instrument-action="exercise-review"]').disabled = !valid;
  }

  function reviewExercise(code) {
    const quantity = overlay.querySelector('#instrument-exercise-qty').valueAsNumber;
    if (exerciseQuantityError(code, quantity)) {
      updateExercise(code);
      return;
    }
    const product = get(code);
    const shares = quantity * product.ratio;
    portfolioDrawer('Review exercise', `<div class="ma-detail-intro"><h3>${code} → ${product.underlying}</h3></div>${
      details([['Units to exercise', fmt(quantity)], ['Shares to receive', fmt(shares)], ['Exercise price / share', money(product.exercisePrice)], ['Exercise amount', money(shares * product.exercisePrice)], ['Processing', 'Same business day']])
    }<p class="instrument-error" role="alert"></p>`, button('Back', 'exercise-edit', `${code},${quantity}`) + button('Confirm exercise', 'exercise-confirm', `${code},${quantity}`, 'primary'));
  }

  function confirmExercise(code, quantity) {
    const error = exerciseQuantityError(code, quantity);
    if (error) {
      overlay.querySelector('.instrument-error').textContent = error;
      return;
    }
    const product = get(code);
    const shares = quantity * product.ratio;
    const item = {
      id: 'EXR-' + crypto.randomUUID().slice(0, 8).toUpperCase(), code, underlying: product.underlying,
      time: exerciseTime, status: 'Process', quantity, shares, price: product.exercisePrice, amount: shares * product.exercisePrice
    };
    state.exercises.unshift(item);
    persist();
    render();
    exerciseDetail(item.id);
    toast(item.id + ' · exercise request recorded');
  }

  function openExerciseHistory(code) {
    const back = holding(code) ? button('Back', 'position', code) : button('Close', 'close', '');
    portfolioDrawer(`Exercise history · ${esc(code)}`, exerciseTable(code), back);
  }

  function exerciseTable(code) {
    const rows = code ? state.exercises.filter(item => item.code === code) : state.exercises;
    if (!rows.length) {
      return code ? MAPSHub.empty(`No exercise requests recorded for ${code}`) : MAPSHub.empty('No exercise requests', 'Exercise a right or warrant from Portfolio Detail.', 'clipboard-list');
    }
    return `<table class="data"><thead><tr>${code ? '' : '<th>Instrument</th>'}<th>Submitted</th><th>Quantity (units)</th>${code ? '' : '<th>Exercise amount</th>'}<th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(item => `<tr>${code ? '' : `<td><strong>${esc(item.code)}</strong></td>`}<td>${esc(item.time)}</td><td>${fmt(item.quantity)}</td>${code ? '' : `<td>${money(item.amount)}</td>`}<td>${exerciseStatus(item.status)}</td><td>${button('View details', 'exercise-detail', item.id, 'small')}</td></tr>`).join('')}</tbody></table>`;
  }

  function exerciseStatus(label) {
    return `<span class="status ${{ Process: 'Open', Success: 'Filled', Cancelled: 'Withdrawn' }[label] || ''}">${esc(label)}</span>`;
  }

  function exerciseDetail(id) {
    const item = state.exercises.find(row => row.id === id);
    if (!item) return;
    const process = isProcessing(item);
    const late = afterCutoff(item);
    portfolioDrawer('Exercise details', `<div class="ma-detail-intro"><h3>${esc(item.code)} → ${esc(item.underlying)}</h3></div>${
      details([['Transaction ID', esc(id)], ['Submitted', esc(item.time)], ['Status', exerciseStatus(item.status)], ['Quantity (units)', fmt(item.quantity)], ['Shares to receive', fmt(item.shares)], ['Exercise price / share', money(item.price)], ['Exercise amount', money(item.amount)], ['Processing', late ? 'Next business day' : 'Same business day']])
    }${process ? `<div class="notice">${late ? 'The cancellation window has closed.' : 'Cancellation closes at 12:00 WIB.'}</div>` : ''}`,
    button('Exercise history', 'exercise-history', item.code) + (process ? button('Cancel exercise', 'exercise-cancel-review', id, '', late) + button('Complete exercise', 'exercise-complete', id, 'primary') : ''));
  }

  function finishExercise(id, settle) {
    const item = state.exercises.find(row => row.id === id);
    if (!item || !isProcessing(item)) return;
    if (!settle && afterCutoff(item)) return;
    if (settle) {
      const source = holding(item.code);
      if (!source || Math.round(source.lot * 100) < item.quantity || state.cash < item.amount) {
        toast('The reserved position or cash could not be settled.');
        return;
      }
      let destination = holding(item.underlying);
      if (!destination) {
        destination = { code: item.underlying, lot: 0, avg: 0 };
        state.holdings.push(destination);
      }
      const existingShares = Math.round(destination.lot * 100);
      const cost = item.amount + source.avg * item.quantity;
      destination.avg = (destination.avg * existingShares + cost) / (existingShares + item.shares);
      destination.lot = (existingShares + item.shares) / 100;
      source.lot = (Math.round(source.lot * 100) - item.quantity) / 100;
      state.holdings = state.holdings.filter(row => row.lot > 0);
      state.cash -= item.amount;
    }
    item.status = settle ? 'Success' : 'Cancelled';
    persist();
    render();
    exerciseDetail(id);
    toast(id + ' · ' + (settle ? 'exercise completed' : 'exercise cancelled'));
  }

  function derivativeChart(code) {
    const product = get(code);
    const prices = MAPSHub.closes(code).slice(-24);
    return `<div class="instrument-right-chart"><div class="panel-header"><div><h3 class="panel-title">${esc(code)} price</h3><span class="tiny muted">Illustrative prices · IDR per unit</span></div><span class="tag demo">DEMO</span></div>
      ${MAPSHub.lineChart([{ values: prices, color: 'var(--orange)' }], { area: true, ariaLabel: code + ' sample price chart', format: value => fmt(value) })}
      ${details([['Underlying stock', product.underlying], ['Trading period', product.trading], ['Exercise period', product.exercise], ['Exercise price / share', money(product.exercisePrice)]])}
    </div>`;
  }

  const commands = {
    close: () => closeModal(),
    position: code => positionDetail(code),
    exercise: code => openExercise(code),
    'exercise-max': code => {
      overlay.querySelector('#instrument-exercise-qty').value = Math.min(availableExerciseUnits(code), affordableExerciseUnits(get(code)));
      updateExercise(code);
    },
    'exercise-review': code => reviewExercise(code),
    'exercise-edit': openExercise,
    'exercise-confirm': (code, quantity) => confirmExercise(code, Number(quantity)),
    'exercise-history': openExerciseHistory,
    'exercise-detail': exerciseDetail,
    'exercise-cancel-review': id => portfolioDrawer('Cancel exercise?', '<div class="notice">Cancelling releases the reserved units and funds back to your portfolio.</div>', button('Back', 'exercise-detail', id) + button('Cancel exercise', 'exercise-cancel', id, 'danger')),
    'exercise-cancel': id => finishExercise(id, false),
    'exercise-complete': id => finishExercise(id, true)
  };

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-instrument-action]');
    if (target) commands[target.dataset.instrumentAction]?.(...target.dataset.value.split(','));
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'instrument-exercise-qty') {
      updateExercise(overlay.querySelector('[data-instrument-action="exercise-review"]').dataset.value);

    }
  });

  window.MAPSInstruments = { get, isEtf, normalizeCode, normalizeCodes, migrateEtfAccount, quotes, initialHoldings, reservedCash, reservedLots, tag, positionFields, button, exerciseTable, derivativeChart };
})();
