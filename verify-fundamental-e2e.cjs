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
    await details.getByRole('tab', { name: 'Fundamental', exact: true }).click();
    const financial = page.locator('[data-financial-code="BBCA"]');
    await financial.getByRole('button', { name: 'Coba lagi', exact: true }).click();
    const field = name => financial.locator('[data-financial-field="' + name + '"]');
    const button = name => financial.getByRole('button', { name, exact: true });

    await field('year').waitFor();
    const financialTabs=financial.getByRole('tablist',{name:'Financial view'});
    const statementsTab=financialTabs.getByRole('tab',{name:'Financial Statements',exact:true});
    assert.equal(await statementsTab.getAttribute('aria-selected'),'true');
    assert((await statementsTab.getAttribute('class')).includes('tab active'));
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>{state.theme=theme;render()},theme);
      const chip=button('Quarterly');
      assert.equal(await chip.getAttribute('aria-pressed'),'true');
      assert.equal(await chip.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
      assert(await chip.evaluate(el=>el.classList.contains('chip')&&el.parentElement.classList.contains('sd-filter-chips')));
    }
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

    assert.deepEqual(await field('kind').locator('option').evaluateAll(options=>options.map(o=>o.value)),['income','balance','cashflow','key']);
    await field('kind').selectOption('key');
    await button('Ratios').click();
    assert(await financial.getByRole('heading',{name:'Quarterly Ratios'}).isVisible());
    await button('Visual').click();
    const band=financial.locator('[data-valuation-band]');
    const metric=field('valuation');
    assert.deepEqual(await metric.locator('option').allTextContents(),['PER TTM','PBV']);
    for(const [key,label] of [['pe','PER TTM'],['pb','PBV']]){
      await metric.selectOption(key);
      assert.equal(await band.count(),1);
      assert.equal(await band.getAttribute('data-valuation-band'),key);
      assert.equal(await band.locator('svg rect').count(),5);
      assert(await band.getByRole('img',{name:new RegExp('Illustrative '+label+' over time')}).isVisible());
    }
    await field('kind').selectOption('income');
    await field('year').selectOption('2026');
    await button('Quarterly').click();
    await statementsTab.press('ArrowRight');
    const compareTab=financialTabs.getByRole('tab',{name:'Compare Financial Statements',exact:true});
    assert.equal(await compareTab.getAttribute('aria-selected'),'true');
    assert(await compareTab.evaluate(el=>el===document.activeElement));
    assert(await financial.getByRole('tabpanel',{name:'Compare Financial Statements',exact:true}).isVisible());
    await field('peer').locator('option[value="BMRI"]').waitFor({ state: 'attached' });
    await field('peer').selectOption('BMRI');
    await financial.getByRole('columnheader', { name: 'BMRI · IDR' }).waitFor();
    assert(await financial.getByRole('columnheader', { name: 'BBCA · IDR' }).isVisible());
    assert(await field('period').isVisible());

    await details.getByRole('tab',{name:'Technical',exact:true}).click();
    const technicalQuote=page.locator('.sd-detail-content .technical-price');
    for(const width of [1600,390]){
      await page.setViewportSize({width,height:950});
      assert(await technicalQuote.evaluate(el=>{
        const [price,change]=[...el.children].map(child=>child.getBoundingClientRect());
        return price.right<=change.left&&price.top<change.bottom&&change.top<price.bottom;
      }), 'Technical price and change share one row at '+width);
    }
    await page.setViewportSize({width:1600,height:1050});
    await page.locator('[data-page="research"]').click();
    assert.equal(await page.locator('.rail-nav [data-page="research"]').getAttribute('aria-current'), 'page');
    await page.locator('.rp-main-tabs').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#workspace [data-fund-code], #workspace table').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Passed financial data retry, exact source values, nested rows, periods, ratios, issuer comparison and navigation to Research.');
  } finally {
    await browser?.close();
    server?.kill();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
