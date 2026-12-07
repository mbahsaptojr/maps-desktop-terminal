const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn } = require('node:child_process');

const base = process.env.MAPS_TEST_URL || 'http://127.0.0.1:4173';

(async () => {
  let server;
  let browser;
  try {
    try {
      await fetch(base, { signal: AbortSignal.timeout(1000) });
    } catch {
      server = spawn(process.execPath, ['tools/serve.cjs'], {
        stdio: 'ignore',
        env: { ...process.env, MAPS_PORT: new URL(base).port }
      });
      for (let attempt = 0; attempt < 40; attempt++) {
        try {
          await fetch(base, { signal: AbortSignal.timeout(500) });
          break;
        } catch {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    }

    browser = await chromium.launch({ headless: true, channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1600, height: 1050 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://s3.tradingview.com/**', route => route.fulfill({ contentType: 'application/javascript', body: '' }));

    let failedOnce = false;
    await page.route('**/data/fundamentals/BBCA.json', route => {
      if (failedOnce) return route.continue();
      failedOnce = true;
      return route.fulfill({ status: 503, body: 'Unavailable' });
    });

    await page.goto(base + '/#watchlist/BBCA');
    const details = page.getByRole('tablist', { name: 'Details', exact: true });
    await details.getByRole('tab', { name: 'Financial', exact: true }).click();
    const financial = page.locator('[data-financial-code="BBCA"]');
    await financial.getByRole('button', { name: 'Coba lagi', exact: true }).click();
    const field = name => financial.locator('[data-financial-field="' + name + '"]');
    const button = name => financial.getByRole('button', { name, exact: true });

    await field('year').waitFor();
    assert.equal(await field('kind').inputValue(), 'income');
    assert.deepEqual(await field('kind').locator('option').evaluateAll(options=>options.map(o=>o.value)),['income','balance','cashflow']);
    assert.equal(await financial.locator('.financial-report-nav').count(),0);
    const source = JSON.parse(fs.readFileSync('dist/data/fundamentals/BBCA.json', 'utf8')).reports['income-quarterly'];
    const revenue = source.rows.find(row => row.key === 'TotalRevenue');
    await field('unit').selectOption('original');
    assert.equal(
      await financial.locator('tbody tr').first().locator('td').first().textContent(),
      Number(revenue.values[0]).toLocaleString('en-US', { maximumFractionDigits: 2 })
    );

    await button('Revenue').click();
    await button('Interest Income').click();
    assert.equal(await button('Interest Income').getAttribute('aria-expanded'), 'true');
    await field('query').fill('unavailable test line item');
    assert.equal(await financial.locator('tbody tr').count(), 0);
    await field('query').fill('');
    await field('unit').selectOption('billions');
    await button('Cumulative').click();
    await field('year').selectOption('2025');
    assert(await financial.getByRole('columnheader', { name: '12M', exact: true }).isVisible());
    await button('Visual').click();
    assert.equal(await financial.getByRole('heading', { name: 'Income Statement', exact: true }).count(),1);
    const annualIncome=JSON.parse(fs.readFileSync('dist/data/fundamentals/BBCA.json','utf8')).reports['income-annual'];
    const annualIndex=annualIncome.periods.findIndex(p=>p.startsWith('2025'));
    const annualRevenue=annualIncome.rows.find(row=>row.key==='TotalRevenue').values[annualIndex];
    const displayed=(Number(annualRevenue)/1e9).toLocaleString('en-US',{maximumFractionDigits:2})+' IDR';
    assert.equal(await financial.locator('.financial-visual').getByText(displayed,{exact:true}).count(),1);
    const incomeFigure=financial.locator('[data-financial-sankey="income"]');
    assert(await incomeFigure.locator('.financial-income-ribbons path').count()>2);
    assert(await incomeFigure.getByText('Earnings Before Tax',{exact:true}).isVisible());
    assert.equal(await incomeFigure.getByText('Gross Profit',{exact:true}).count(),0);
    assert(await incomeFigure.locator('.financial-income-plot').evaluate(plot=>[...plot.querySelectorAll('.financial-income-label')].every(label=>label.getBoundingClientRect().bottom<=plot.getBoundingClientRect().bottom)));
    assert.equal(await incomeFigure.getByText(displayed,{exact:true}).count(),1);
    await field('kind').selectOption('cashflow');
    const cashFlow=financial.locator('[data-financial-sankey="cashflow"]');
    assert(await cashFlow.isVisible());
    assert(await cashFlow.locator('.financial-sankey-ribbon').count()>3);
    assert.equal(await financial.getByRole('heading',{name:'Cash Flow',exact:true}).count(),1);
    assert.match(await cashFlow.textContent(),/Operating Cash Flow/);
    assert.match(await cashFlow.textContent(),/Ending Cash Balance/);

    await field('kind').selectOption('balance');
    assert(await financial.getByRole('heading',{name:'Balance Sheet',exact:true}).isVisible());
    assert.equal(await field('peer').count(),0);
    await details.getByRole('tab',{name:'Key Stats',exact:true}).click();
    await page.locator('[data-keystats-code="BBCA"]').waitFor();
    await details.getByRole('tab',{name:'Comparison',exact:true}).click();
    await page.locator('.sd-detail-panel .sc-table').waitFor();

    await page.locator('[data-page="research"]').click();
    assert.equal(await page.locator('.rail-nav [data-page="research"]').getAttribute('aria-current'), 'page');
    await page.locator('.rp-main-tabs').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#workspace [data-fund-code], #workspace table').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Passed financial data retry, exact source values, nested rows, periods, the three statements and separate issuer tabs.');
  } finally {
    await browser?.close();
    server?.kill();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
