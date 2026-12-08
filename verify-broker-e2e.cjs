const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn } = require('node:child_process');

const base = process.env.MAPS_TEST_URL || 'http://127.0.0.1:4173';
let browser, page, server;

(async () => {
  try { await fetch(base, { signal: AbortSignal.timeout(1000) }); }
  catch {
    server = spawn(process.execPath, ['tools/serve.cjs'], { stdio: 'ignore' });
    for (let i = 0; i < 40; i++) {
      try { await fetch(base, { signal: AbortSignal.timeout(500) }); break; }
      catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    }
  }
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1728, height: 1040 }, timezoneId: 'America/Los_Angeles' });
  page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://s3.tradingview.com/**', route => route.abort());
  await page.clock.install({ time: new Date('2026-11-16T10:00:00+07:00') });
  fs.mkdirSync('test-results', { recursive: true });
  await page.goto(base);
  await page.locator('[data-page="broker"]').waitFor();
  const snap = name => page.screenshot({ path: 'test-results/broker-' + name + '.png' });
  const selector = (name, value) => page.locator(`[data-hub-set="ba.${name}"][data-value="${value}"]`);
  const select = name => page.locator(`select[data-hub-select="ba.${name}"]`);
  const tab = name => selector('tab', name).click();
  const panel = id => page.locator(`[data-ba-panel="${id}"]`);
  const panelHeight = id => panel(id).evaluate(el => Math.round(el.getBoundingClientRect().height));
  const verifyResize = async ids => {
    for (const id of ids) {
      const grip = panel(id).locator(`:scope > [data-ba-resize="${id}"]`);
      const original = await panelHeight(id);
      await grip.press('ArrowDown');
      assert.equal(await panelHeight(id), Math.max(250, original + 24), id + ' resizes from its bottom handle');
      assert.equal(await panel(id).locator(':scope > .ba-card-body').getAttribute('tabindex'), '0');
      await grip.press('Home');
      assert.equal(await panelHeight(id), original, id + ' restores its default height');
    }
  };
  const date = () => page.locator('[data-ba-date="day"]').inputValue();
  const activityRows = () => page.locator('[data-ba-activity-row]').evaluateAll(rows => rows.map(row => [row.dataset.baActivityRow, row.dataset.side, Number(row.dataset.value)]));
  const netTable = () => page.locator('.ba-transaction-table [data-ba-open-stock]').evaluateAll(buttons => buttons.map(button => button.dataset.baOpenStock));
  const changeDate = (name, value) => page.locator(`[data-ba-date="${name}"]`).fill(value);

  await page.locator('[data-page="broker"]').click();
  assert.equal(await date(), '2026-11-16', 'Broker uses Jakarta even in a browser in California');
  await page.locator('[data-ba-step="-1"]').click();
  assert.equal(await date(), '2026-11-13', 'Previous session skips the weekend');
  await changeDate('day', '2026-11-14');
  assert.equal(await date(), '2026-11-13', 'A weekend input is rejected');
  await changeDate('day', '2026-08-17');
  assert.equal(await date(), '2026-11-13', 'A published exchange holiday is rejected');
  await page.clock.runFor(3200);
  const activityPicker = page.locator('.ba-activity-brokers');
  await activityPicker.locator('[data-ba-activity-remove="YP"]').click();
  await page.getByText('Select a broker', { exact: true }).waitFor();
  await page.locator('#ba-broker-q').fill('Indo Premier');
  await page.locator('[data-ba-pick-broker="PD"]').click();
  assert.equal(await activityPicker.locator('[data-ba-activity-remove="PD"]').count(), 1);
  await verifyResize(['chart', 'topbuy', 'topsell']);
  const before = await activityRows();
  for (const code of ['CC', 'AK', 'NI', 'XL']) {
    await page.locator('#ba-broker-q').fill(code);
    await page.locator('[data-ba-pick-broker="' + code + '"]').click();
  }
  assert.equal(await activityPicker.locator('[data-ba-activity-remove]').count(), 5);
  assert(await activityPicker.getByRole('button', { name: 'Add broker', exact: true }).isDisabled());
  for (const code of ['NI', 'XL', 'AK']) await activityPicker.locator('[data-ba-activity-remove="' + code + '"]').click();
  const combined = await page.locator('[data-ba-activity-row]').first().evaluate(row => {
    const v = MAPSHub.view('ba'), date = new Date(v.day + 'T12:00:00+07:00');
    const net = ['PD', 'CC'].reduce((sum, broker) => sum + MAPSHub.matchedBrokerTotals(broker, row.dataset.baActivityRow, [date], v).nVal, 0);
    return [Number(row.dataset.value), Math.abs(net)];
  });
  assert.equal(combined[0], combined[1]);
  assert.match(await page.locator('.ba-chart-panel .panel-title').textContent(), /PD, CC/);
  await snap('activity-multiple-brokers');
  await activityPicker.locator('[data-ba-activity-remove="CC"]').click();
  assert.deepEqual(await activityRows(), before);
  const chips = await page.locator('[data-ba-remove-series]').evaluateAll(nodes => nodes.map(node => node.dataset.baRemoveSeries));
  assert.equal(chips.length, 6, 'The chart starts with the default six stocks');
  const extraStocks = [];
  for (const side of ['topbuy', 'topsell']) {
    const toggle = panel(side).locator('[data-ba-series-toggle][aria-pressed="false"]').first();
    extraStocks.push(await toggle.getAttribute('data-ba-series-toggle'));
    await toggle.click();
  }
  const extraFromSearch = before.map(row => row[0]).find(code => !chips.includes(code) && !extraStocks.includes(code));
  await page.getByRole('button', { name: 'Add stock to chart' }).click();
  await page.getByRole('combobox', { name: 'Add stock to chart' }).fill(extraFromSearch);
  await page.locator('[data-panel-stock="' + extraFromSearch + '"]').click();
  await panel('chart').locator('[data-chart-series="' + extraFromSearch + '"]').waitFor({ state: 'attached' });
  assert.deepEqual(await panel('chart').locator('[data-ba-remove-series]').evaluateAll(nodes => nodes.map(node => node.dataset.baRemoveSeries)),
    [...chips, ...extraStocks, extraFromSearch]);
  const strokes = await panel('chart').locator('[data-chart-series]').evaluateAll(paths => paths.map(path => getComputedStyle(path).stroke));
  assert.equal(new Set(strokes).size, 9, 'All nine lines are plotted with distinct colors');
  await page.getByRole('button', { name: 'Remove ' + extraFromSearch + ' from chart', exact: true }).and(panel('chart').locator('button')).click();
  assert.equal(await panel('chart').locator('[data-ba-remove-series]').count(), 8);
  await page.getByRole('button', { name: 'Reset chart', exact: true }).click();
  assert.equal(await panel('chart').locator('[data-ba-remove-series]').count(), chips.length);
  assert.equal(await page.locator('.ba-spark').first().locator('i').count(), 7);
  assert.equal(new Set(before.map(row => row[0])).size, before.length);
  await selector('activityRange', '1W').click();
  await selector('basis', 'Volume').click();
  assert.deepEqual(await activityRows(), before, 'Chart range and unit leave the selected-day rankings unchanged');
  await selector('activityRange', '1D').click();
  await selector('basis', 'Value').click();
  await page.locator('.ba-chart svg').waitFor();
  await page.locator('.ba-chart .hub-fit').hover();
  assert.match(await page.locator('.hub-tip').textContent(), /IDR/);
  await selector('net', 'Gross').click();
  await page.locator('[data-ba-sort="topbuy"][data-column="value"]').click();
  const sorted = (await activityRows()).filter(row => row[1] === 'b');
  assert(sorted.every((row, i) => !i || row[2] >= sorted[i - 1][2]));
  await page.locator('[data-ba-sort="topbuy"][data-column="value"]').click();
  await selector('net', 'Net').click();
  await snap('activity');
  await tab('Broker Transaction');
  assert.equal(await date(), '2026-11-13');
  await verifyResize(['transaction-map', 'transaction-table']);
  assert.match(await page.locator('.ba-tx-table-meta').textContent(), /PD · Indo Premier/);
  const top20 = await netTable();
  assert.equal(top20.length, 20);
  const activitySet = new Set(before.map(row => row[0]));
  assert(top20.every(code => activitySet.has(code)));
  const transactionMap=panel('transaction-map');
  assert.doesNotMatch(await transactionMap.innerText(),/Last price ·|Last price vs|\d+ points ·/);
  assert.equal(await transactionMap.locator('[data-ba-tx-readout]').innerText(),'Hover a point for details.');
  const points = page.locator('[data-ba-tx-point]');
  assert(await points.count() > 0);
  const pointKey = await points.first().getAttribute('data-ba-tx-point');
  const changes = await points.first().evaluate(point => {
    const [broker, ...symbol] = point.dataset.baTxPoint.split('-'), code = symbol.join('-');
    const H = MAPSHub, v = H.view('ba'), s = H.stockBy(code);
    const a = H.matchedBrokerTotals(broker, code, [new Date(v.day + 'T12:00:00+07:00')], v);
    const reference = MAPSBrokerModel.netPrice(a.nVal, a.nLot);
    const initial = s.price;
    s.price = Math.max(1, Math.round(reference * (initial > reference ? .96 : 1.04)));
    MAPSBroker.refreshMarketData([code]);
    const next = document.querySelector('[data-ba-tx-point="' + point.dataset.baTxPoint + '"]').dataset.quadrant;
    s.price = initial;
    MAPSBroker.refreshMarketData([code]);
    return [point.dataset.quadrant, next];
  });
  assert.notEqual(changes[0], changes[1], 'A simulated quote crossing the reference moves the point between quadrants');
  await points.first().focus();
  assert.match(await page.locator('[data-ba-tx-readout]').textContent(), /(?:S|B)\.Avg.*Last/);
  await points.first().press('Enter');
  assert.equal(await page.locator(`[data-ba-tx-point="${pointKey}"]`).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator(`td[data-ba-tx-cell="${pointKey}"].chosen`).count(), 1);
  await select('top').selectOption('50');
  const top50 = await netTable();
  assert.equal(top50.length, 50);
  assert(top20.every(code => top50.includes(code)));
  assert(await page.locator('[data-ba-shared]').isDisabled());
  await page.locator('[data-ba-picker="transaction"]').click();
  await page.locator('#ba-transaction-q').fill('UBS');
  await page.locator('#ba-transaction-q').press('Enter');
  const ak50 = await netTable();
  await page.locator('[data-ba-shared]').check();
  const common = new Set(top50.filter(code => ak50.includes(code)));
  assert.deepEqual(new Set(await netTable()), common);
  await page.getByRole('tab', { name: 'PD', exact: true }).click();
  assert.deepEqual(new Set(await netTable()), common);
  await page.locator('[data-ba-tx-remove="AK"]').click();
  assert(await page.locator('[data-ba-shared]').isDisabled());
  assert.equal(await page.locator('[data-ba-shared]').isChecked(), false);
  await snap('transaction');
  await points.first().focus();
  await points.first().press('Enter');
  await page.locator('[data-ba-tx-readout]').getByRole('button', { name: 'Stock Activity' }).click();
  assert.equal(await date(), '2026-11-13');
  assert.match(await panel('broker-daily-activity').locator('.ba-picker').textContent(), /PD/);

  await page.locator('[data-ba-clear-stock]').click();
  await page.locator('.ba-one-stock-placeholder').getByText('Search Stocks').waitFor();
  assert.equal(await page.locator('.ba-grid').count(), 0);
  await page.locator('[data-ba-stock-search]').click();
  await page.getByRole('combobox', { name: 'Search Broker stock' }).fill('BBCA');
  await page.locator('[data-panel-stock="BBCA"]').click();
  assert.equal(await page.locator('[data-ba-clear-stock]').count(), 1);
  assert.match(await page.locator('.ba-one-stock').textContent(), /BBCA.*Bank Central Asia/);
  assert.deepEqual(await page.locator('.ba-grid > [data-ba-panel]').evaluateAll(nodes => nodes.map(node => node.dataset.baPanel)),
    ['broker-flow', 'broker-summary', 'broker-distribution', 'broker-daily-activity', 'stock-insider']);
  assert.equal(await page.getByRole('tablist', { name: 'Ownership views' }).count(), 0);
  assert.doesNotMatch(await page.locator('.ba-grid').textContent(), /Sample ·|Simulated gross trades · Investor type follows the order initiator/);
  await verifyResize(['broker-flow', 'broker-summary', 'broker-daily-activity', 'stock-insider']);
  await panel('broker-flow').locator('.ba-price-line').waitFor();
  await select('flowPrice').selectOption('Candles');
  await panel('broker-flow').locator('.ba-candle').first().waitFor();
  await select('flowPrice').selectOption('Off');
  assert.equal(await panel('broker-flow').locator('.ba-price-line,.ba-candle').count(), 0);
  await select('flowPrice').selectOption('Line');
  const summary = panel('broker-summary'), distribution = panel('broker-distribution');
  const firstRow = page.locator('[data-ba-panel="broker-flow"],[data-ba-panel="broker-summary"],[data-ba-panel="broker-distribution"]');
  const heights = () => firstRow.evaluateAll(panels => panels.map(panel => Math.round(panel.getBoundingClientRect().height)));
  assert.equal(new Set(await heights()).size, 1, 'The three desktop panels start at equal heights');
  const grip = distribution.locator('[data-ba-resize]');
  const originalHeight = (await heights())[2];
  await grip.press('ArrowUp');
  assert.equal((await heights())[2], originalHeight - 24);
  await grip.scrollIntoViewIfNeeded();
  const handle = await grip.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2 - 46, { steps: 4 });
  await page.mouse.up();
  assert.equal((await heights())[2], originalHeight - 70);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('maps-broker-panel-heights-v1'))['broker-distribution']), originalHeight - 70);
  await grip.press('Home');
  assert.equal(new Set(await heights()).size, 1, 'Reset restores automatic alignment');

  const consistency = await page.evaluate(() => {
    const H = MAPSHub, days = H.tradingDays(5, new Date('2026-11-13T12:00:00+07:00'));
    for (const code of ['BBCA', 'ITMG', 'GOTO']) for (const market of H.MARKETS) for (const investor of H.INVESTORS) {
      const filters = { market, investor };
      const pairs = H.matchedBrokerPairs(code, days, filters);
      for (const b of H.brokers) {
        const gross = H.matchedBrokerTotals(b.code, code, days, filters);
        for (const [side, role] of [['b', 'buyer'], ['s', 'seller']]) {
          const expected = pairs.filter(pair => pair[role] === b.code);
          if (expected.reduce((sum, pair) => sum + pair.value, 0) !== gross[side + 'Val'] ||
              expected.reduce((sum, pair) => sum + pair.lot, 0) !== gross[side + 'Lot']) return [code, market, investor, b.code, side];
        }
      }
    }
    return null;
  });
  assert.equal(consistency, null);
  await summary.locator('[data-hub-set="ba.net"][data-value="Gross"]').click();
  const chart = distribution.locator('[data-ba-sankey]');
  assert.equal(await distribution.getByText(/^Matched flows/).count(), 0);
  const plotFits = async () => chart.locator('.ba-sankey-plot').evaluate(plot => {
    const box = plot.getBoundingClientRect();
    return [...plot.children].every(child => child.getBoundingClientRect().bottom <= box.bottom + 1);
  });
  assert(await plotFits(), 'Sankey stays inside the chart area');
  for (const [basis, metric] of [['Value', 'data-value'], ['Volume', 'data-lot']]) {
    await selector('distributionBasis', basis).click();
    const total = Number(await chart.getAttribute('data-total'));
    assert(total > 0);
    for (const side of ['b', 's']) {
      assert.equal(Number(await summary.locator('[data-ba-summary-gross="' + side + '"]').getAttribute(metric)), total);
      const rail = await chart.locator('[data-distribution-side="' + side + '"]').evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.dataset.amount), 0));
      assert.equal(rail, total);
    }
  }
  await selector('distributionBasis', 'Value').click();
  const node = chart.locator('[data-distribution-side="b"]').first();
  await node.press('Enter');
  assert.equal(await node.getAttribute('aria-pressed'), 'true');
  assert(await chart.locator('[data-ba-sankey-flow].is-related').count() > 0);
  const ribbon = chart.locator('[data-ba-sankey-flow].is-related').first();
  await ribbon.dispatchEvent('pointermove', { clientX: 1300, clientY: 400, pointerType: 'mouse' });
  assert.match(await page.locator('.ba-sankey-tip').textContent(), /Gross value.*Lots.*Average price/s);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.ba-sankey-tip').count(), 0);
  await node.press('Enter');
  assert.equal(await node.getAttribute('aria-pressed'), 'false');
  await summary.locator('[data-hub-set="ba.net"][data-value="Net"]').click();
  await summary.locator('[data-ba-link="summary"]').click();
  await summary.locator('[data-ba-local-filter="market"]').selectOption('Tunai');
  assert.equal(await select('market').inputValue(), 'Regular');
  await distribution.locator('[data-ba-sankey]').waitFor();
  await summary.locator('[data-ba-link="summary"]').click();
  assert.equal(await summary.locator('[data-ba-local-filter]').count(), 0);
  const calendar = panel('broker-daily-activity');
  const dailyBrokers=await calendar.locator('[data-ba-daily-remove]').evaluateAll(nodes=>nodes.map(node=>node.dataset.baDailyRemove));
  const total = await calendar.locator('[data-calendar-total="value"]').getAttribute('data-value');
  const cells = await calendar.locator('[data-net-value]').evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.dataset.netValue), 0));
  assert.equal(Number(total), cells);
  await calendar.locator('[data-ba-focus-date="2026-11-12"]').click();
  assert.equal(await date(), '2026-11-12');
  assert.match(await summary.textContent(), /12 Nov 2026/);
  assert.deepEqual(await calendar.locator('[data-ba-daily-remove]').evaluateAll(nodes=>nodes.map(node=>node.dataset.baDailyRemove)),dailyBrokers);
  assert.equal(await calendar.locator('[data-calendar-total="value"]').getAttribute('data-value'),total);
  await summary.locator('[data-ba-include-broker]').first().click();
  await selector('dailyView', 'Table').click();
  assert.equal(await calendar.locator('tbody tr').count(), 10);
  await calendar.getByRole('button', { name: 'Next', exact: true }).click();
  assert.match(await calendar.locator('.ba-pagination span').textContent(), /^2 \/ /);
  await selector('dailyMode', 'Monthly').click();
  assert((await calendar.locator('tbody tr').count()) > 1);
  assert.doesNotMatch(await panel('stock-insider').innerText(),/Demo (director|commissioner|shareholder)/i);
  await panel('broker-flow').getByRole('button', { name: 'Maximize Broker Flow' }).click();
  assert.equal(await page.locator('.ba-grid > .ba-card:visible').count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.ba-grid > .ba-card:visible').count(), 5);
  await page.locator('#workspace').evaluate(el => { el.scrollTop = 0; });
  await panel('broker-flow').locator('.ba-price-line').waitFor();
  await snap('stock');

  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    for (const view of ['Stock Activity', 'Broker Transaction']) {
      await tab(view);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, view + ' overflow at ' + width);
      if (view === 'Stock Activity') assert(await plotFits(), 'Sankey fits its plot at ' + width);
    }
  }
  await page.evaluate(() => { state.theme = 'light'; render(); });
  await snap('transaction-mobile-light');
  await tab('Stock Activity');
  await snap('stock-mobile-light');
  await tab('Broker Transaction');
  await page.locator('[data-ba-picker="transaction"]').click();
  await page.locator('#ba-transaction-q').fill('UBS');
  await page.locator('#ba-transaction-q').press('Enter');
  await page.reload();
  await page.locator('[data-page="broker"]').click();
  assert.equal(await date(), '2026-11-16');
  await tab('Broker Transaction');
  assert.equal(await select('top').inputValue(), '50');
  assert.match(await page.locator('.ba-tx-table-meta').textContent(), /PD · Indo Premier/);
  assert.equal(await page.getByRole('tab', { name: 'AK', exact: true }).count(), 1, 'Comparison brokers are restored');

  assert.deepEqual(errors, []);
  console.log('Passed adding more than six stocks, Stock Activity panels, matched gross Sankey, resize, cross-links, quote map and responsive layout.');
})().catch(async error => {
  console.error(error);
  await page?.screenshot({ path: 'test-results/broker-failure.png' }).catch(() => {});
  process.exitCode = 1;
}).finally(async () => {
  await browser?.close();
  server?.kill();
});
