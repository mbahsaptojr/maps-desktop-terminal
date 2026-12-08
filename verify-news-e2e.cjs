'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const authenticate = require('./tools/auth-test-session.cjs');

const base = process.env.MAPS_TEST_URL || 'http://127.0.0.1:4173';
const key = 'maps-news-bookmarks-v1';
const screenshots = 'test-results/news';

async function verify() {
  await fs.mkdir(screenshots,{recursive:true});
  const browser = await chromium.launch({headless:true,channel:process.env.MAPS_TEST_BROWSER||'chrome'});
  let page;
  try {
    const context = await browser.newContext({viewport:{width:1600,height:920}});
    await context.route('https://s3.tradingview.com/**',route=>route.fulfill({contentType:'application/javascript',body:'document.currentScript.parentElement.querySelector(".tradingview-widget-container__widget").append(document.createElement("iframe"));'}));
    await authenticate(context,base);
    page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    const nav = name=>page.locator('.rail-nav [data-page="'+name+'"]');
    const results = page.locator('#news-results');
    const rows = page.locator('.news-row');
    const reader = page.locator('#news-reader');
    const filters = page.locator('[data-news-filters]');
    const filterPanel = page.locator('#news-filters');
    const category = page.locator('#news-category');
    const chooseCategory = async value=>{
      if (await filterPanel.isHidden()) await filters.click();
      await category.selectOption(value);
      await filters.click();
    };
    const search = page.getByRole('searchbox',{name:'Search news',exact:true});
    const saved = page.locator('[data-news-saved]');
    const currentPage = ()=>page.locator('.news-pagination [aria-current="page"]').textContent();
    const articleId = id=>'maps-demo-news-'+id;
    const selected = ()=>reader.getAttribute('data-article');
    const bookmark = (scope,id)=>scope.locator('[data-news-bookmark="'+articleId(id)+'"]');
    const listTop = ()=>results.evaluate(node=>node.scrollTop);
    const focusIs = locator=>locator.evaluate(node=>node===document.activeElement);
    const listState = async()=>({
      query:await search.inputValue(),
      category:await category.inputValue(),
      saved:await saved.getAttribute('aria-pressed'),
      page:await page.locator('.news-pagination [aria-current="page"]').allTextContents(),
      ids:await rows.evaluateAll(items=>items.map(item=>item.dataset.newsOpen)),
      scroll:await listTop(),
    });
    const assertFits = async()=>{
      assert(await page.evaluate(()=>{
        const workspace=document.getElementById('workspace');
        return document.documentElement.scrollWidth<=innerWidth&&workspace.scrollWidth<=workspace.clientWidth;
      }),'News fits without workspace-level horizontal overflow');
    };
    const snapshot = name=>page.screenshot({path:screenshots+'/'+name+'.png'});
    const assertEmpty = async()=>{
      assert.equal(await rows.count(),0);
      assert.equal(await reader.locator('.news-detail, figure').count(),0);
      assert.match(await results.innerText(),/No (saved articles|news) match/);
      assert.match(await reader.locator('.news-empty').textContent(),/No (saved articles|news) match/);
    };

    await page.goto(base);
    await nav('research').click();
    const globalSearch = page.locator('.header-search');
    const searchBefore = await globalSearch.innerText();
    await nav('news').click();
    await results.waitFor();
    assert.equal(await nav('news').getAttribute('aria-current'),'page');
    assert.equal(await globalSearch.innerText(),searchBefore);
    assert.equal(await page.locator('.news-sidebar').getByRole('tablist').count(),0);
    assert.equal(await filters.getAttribute('aria-expanded'),'false');
    assert(await filterPanel.isHidden());
    await filters.click();
    assert.deepEqual(await category.locator('option').allTextContents(),['All categories','Market','Company','Economy','Industry','Regulation']);
    await filters.click();
    assert.equal(await rows.count(),10);
    assert.equal(await currentPage(),'1');
    assert.equal(await rows.first().getAttribute('data-selected'),'true');
    assert.equal(await rows.first().locator('.news-headline').getAttribute('aria-current'),'true');
    assert.equal(await selected(),articleId('001'));
    assert.equal(await rows.locator('img').count(),0);
    assert.deepEqual(await rows.first().locator('[data-news-stock]').allTextContents(),['BBCA','BBRI','BMRI']);
    assert.equal(await rows.nth(2).locator('.news-stock-tags').count(),0);
    assert.match(await rows.first().locator('time').innerText(),/13 Nov 2026, 12:00 WIB/);
    const first=await page.evaluate(()=>MAPS_NEWS_ARTICLES[0]);
    assert.equal(await reader.locator('h2').innerText(),first.title);
    assert.equal(await reader.locator('.news-detail-summary').innerText(),first.summary);
    assert.equal(await reader.locator('time').getAttribute('datetime'),first.date);
    assert.match(await reader.locator('.news-meta').innerText(),/MAPS Market Desk.*\n?13 Nov 2026, 12:00 WIB/s);
    assert.deepEqual(await reader.locator('.news-article-body p').allTextContents(),first.body);
    assert.deepEqual(await reader.locator('.news-detail > *').evaluateAll(items=>items.map(node=>node.tagName)),['H2','P','DIV','DIV','FIGURE','DIV']);
    await reader.locator('figure img').evaluate(image=>image.decode());
    assert.match(await reader.locator('.news-reader-tools').innerText(),/FICTIONAL CONTENT/);

    await page.setViewportSize({width:1250,height:630});
    const story = rows.nth(6).locator('.news-headline');
    await story.scrollIntoViewIfNeeded();
    const desktopState = await listState();
    assert(desktopState.scroll>0,'Headlines scroll independently');
    const href = page.url();
    await story.click();
    assert.equal(await selected(),articleId('007'));
    assert.deepEqual(await listState(),desktopState,'Selecting an article leaves the headline results and scroll untouched');
    assert.equal(page.url(),href);
    assert.equal(await reader.evaluate(node=>node.scrollTop),0);
    await reader.evaluate(node=>{node.scrollTop=140});
    assert(await reader.evaluate(node=>node.scrollTop)>0,'Reader can scroll independently');
    assert.equal(await listTop(),desktopState.scroll);
    await bookmark(reader,'007').click();
    assert.equal(await bookmark(reader,'007').getAttribute('aria-pressed'),'true');
    assert.equal(await bookmark(results,'007').getAttribute('aria-pressed'),'true');
    assert.equal(await listTop(),desktopState.scroll);
    await bookmark(results,'007').click();
    assert.equal(await bookmark(reader,'007').getAttribute('aria-pressed'),'false');

    await chooseCategory('Company');
    assert.equal(await selected(),articleId('002'));
    await search.fill('customer verification');
    assert.equal(await rows.count(),1);
    assert.equal(await selected(),articleId('002'));
    assert(await focusIs(search));
    await chooseCategory('Market');
    await assertEmpty();
    assert.equal(await search.inputValue(),'customer verification');
    await search.fill('bond');
    assert.equal(await rows.count(),1);
    assert.equal(await selected(),articleId('006'));
    assert.equal(await reader.locator('.news-related').count(),0);
    await bookmark(reader,'006').click();
    await saved.click();
    assert.equal(await category.inputValue(),'Market');
    assert.equal(await search.inputValue(),'bond');
    assert.equal(await selected(),articleId('006'));
    await bookmark(reader,'006').click();
    await assertEmpty();
    await results.locator('[data-news-reset]').click();
    assert.equal(await selected(),articleId('001'));

    await bookmark(reader,'001').click();
    await page.reload();
    await nav('news').click();
    assert.equal(await bookmark(results,'001').getAttribute('aria-pressed'),'true');
    await saved.click();
    assert.equal(await rows.count(),1);
    assert.equal(await selected(),articleId('001'));
    await saved.click();
    await reader.getByRole('link',{name:'BBCA',exact:true}).click();
    await page.locator('[data-sd-page][data-detail-code=BBCA]').waitFor();
    assert.match(page.url(),/#watchlist\/BBCA$/);
    await nav('news').click();
    await results.getByRole('link',{name:'BBRI',exact:true}).first().click();
    await page.locator('[data-sd-page][data-detail-code=BBRI]').waitFor();
    await nav('news').click();

    await page.getByRole('button',{name:'News page 3',exact:true}).click();
    assert.equal(await currentPage(),'3');
    assert.equal(await selected(),articleId('021'));
    await rows.last().locator('.news-headline').click();
    assert.equal(await selected(),articleId('030'));
    assert.equal(await reader.locator('figure, .news-related').count(),0);
    assert.equal(await reader.locator('.news-article-body p').count(),2);
    assert.equal(await reader.getByRole('link',{name:/Read Original Article/}).count(),0);
    await chooseCategory('Market');
    await search.fill('a');
    await page.setViewportSize({width:760,height:510});
    assert(await results.isVisible());
    assert.equal(await reader.isVisible(),false);
    const narrowStory=rows.last().locator('.news-headline');
    await narrowStory.scrollIntoViewIfNeeded();
    const narrowScroll=await listState();
    assert(narrowScroll.scroll>0,'Narrow list is scrolled before opening the article');
    await narrowStory.press('Enter');
    assert.equal(await results.isVisible(),false);
    assert(await focusIs(reader.locator('h2')));
    await reader.getByRole('button',{name:'Back to News'}).click();
    assert(await focusIs(narrowStory));
    assert.deepEqual(await listState(),narrowScroll,'Back restores the same filtered list, page, and scroll');
    assert.equal(await reader.isVisible(),false);

    await search.fill('');
    for (const theme of ['dark','light']) {
      if (await page.locator('body').getAttribute('data-theme')!==theme) await page.locator('[data-action=theme]').click();
      assert.equal(await page.locator('body').getAttribute('data-theme'),theme);
      for (const width of [1600,1024,760,596]) {
        await page.setViewportSize({width,height:900});
        await assertFits();
        assert(await search.isVisible());
        const sizing=await page.locator('.news-page').evaluate(node=>{
          const sidebar=node.querySelector('.news-sidebar').getBoundingClientRect(), reader=node.querySelector('.news-reader').getBoundingClientRect();
          const toolbar=node.querySelector('.news-toolbar').getBoundingClientRect(), filterButton=node.querySelector('[data-news-filters]').getBoundingClientRect();
          return {ratio:sidebar.width/(sidebar.width+reader.width),aligned:sidebar.top===reader.top&&sidebar.bottom===reader.bottom,
            stacked:sidebar.left===reader.left&&sidebar.width===reader.width,
            buttonFits:filterButton.left>=toolbar.left&&filterButton.right<=toolbar.right};
        });
        assert(sizing.aligned&&sizing.buttonFits);
        if (width>820) {
          assert(sizing.ratio>=.25&&sizing.ratio<=.32);
          assert(await reader.isVisible());
        } else {
          assert(sizing.stacked);
          assert.equal(await reader.isVisible(),false);
        }
        await search.focus();
        await page.keyboard.press('Tab');
        assert(await focusIs(filters));
        assert(await filters.evaluate(node=>node.matches(':focus-visible')&&getComputedStyle(node).outlineStyle==='solid'));
        await page.keyboard.press('Space');
        assert.equal(await filters.getAttribute('aria-expanded'),'true');
        assert(await filterPanel.isVisible());
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        assert(await focusIs(category));
        await category.selectOption('Regulation');
        assert.equal(await selected(),articleId('005'));
        assert(await filters.locator('.news-filter-count').isVisible());
        await assertFits();
        if (width===1600||width===760) await snapshot(theme+'-'+width+'-filters');
        await filterPanel.getByRole('button',{name:'Reset filters'}).click();
        assert.equal(await category.inputValue(),'All');
        assert.equal(await selected(),articleId('001'));
        await filters.click();
        assert(await filterPanel.isHidden());
        if (width===1600||width===760) await snapshot(theme+'-'+width);
        if (width===760) {
          await rows.first().locator('.news-headline').click();
          assert(await reader.isVisible());
          await snapshot(theme+'-'+width+'-reader');
          await reader.getByRole('button',{name:'Back to News'}).click();
        }
      }
    }

    await page.setViewportSize({width:1100,height:850});
    await page.keyboard.press('ControlOrMeta+k');
    await page.locator('#symbol-search').fill('BBCA');
    await page.locator('.panel-stock-popup [data-panel-stock="BBCA"]').waitFor();
    assert.equal(await search.inputValue(),'');
    assert.deepEqual(errors,[]);
    console.log('Passed News filter disclosure and keyboard access, all category choices, combined search and Saved filters, reset, independent panes, narrow Back state, paging, bookmark persistence, stock links, and four widths in both themes.');
  } catch (error) {
    if (page) await page.screenshot({path:screenshots+'/failure.png'}).catch(()=>{});
    throw error;
  } finally {
    await browser.close();
  }
}

verify().catch(error=>{console.error(error);process.exitCode=1;});
