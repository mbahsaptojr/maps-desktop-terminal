'use strict';
(() => {
  let entryPage = 'trading', selectedSection = '', restoring = false;
  const isGuideRoute = () => location.hash === '#guide' || location.hash.startsWith('#guide-');
  const content = () => MAPSWidgets.guideContent() + guideContent();
  const sections = () => [...content().matchAll(/<h3>(.*?)<\/h3>/g)].map(([, title]) => ({
    // Retain the existing Workflow section URL after its heading is renamed.
    title, id: title === 'Trading Workflow' ? 'guide-explore-analyze-trade-review' : 'guide-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
  }));
  function page() {
    const items = sections(); let i = 0;
    if (!items.some(section => section.id === selectedSection)) selectedSection = items[0].id;
    const body = content().replace(/<div class="doc-section">/g, () => {
      const section = items[i++];
      return `<section class="doc-section" id="${section.id}" aria-label="${section.title}" ${section.id === selectedSection ? '' : 'hidden'}>`;
    }).replace(/<\/div>(?=<section class="doc-section"|$)/g, '</section>');
    return `<div class="guide-view">${MAPSWidgets.guideTabs()}<div class="guide-page"><h1 tabindex="-1" id="guide-title">${icon('book-open')}MAPS Desktop Guide</h1><div class="guide-layout"><aside class="guide-toc panel"><h2>On this page</h2><nav aria-label="Guide table of contents">${items.map(({ id, title }) => `<a href="#${id}" ${id === selectedSection ? 'aria-current="location"' : ''}>${title}</a>`).join('')}</nav></aside><article class="guide-document panel" tabindex="0" aria-label="Guide documentation"><h2>MAPS Desktop guide</h2>${body}</article></div></div></div>`;
  }
  function selectSection(id) {
    selectedSection = sections().find(section => section.id === id)?.id || sections()[0].id;
    document.querySelectorAll('.guide-document .doc-section').forEach(section => { section.hidden = section.id !== selectedSection; });
    document.querySelectorAll('.guide-toc a').forEach(link => {
      if (link.hash === '#' + selectedSection) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const panel = document.querySelector('.guide-document');
    if (panel) { panel.scrollTop = 0; panel.scrollLeft = 0; }
  }
  function open() {
    if (state.page !== 'guide') {
      entryPage = state.page;
      history.replaceState({ ...history.state, mapsGuidePage: entryPage }, '', location.href);
      history.pushState({ mapsGuidePage: 'guide' }, '', '#guide');
      selectedSection = sections()[0].id;
    }
    closeModal(); state.page = 'guide'; render(); document.getElementById('guide-title')?.focus();
  }
  function afterRender() {
    if (state.page !== 'guide') {
      // Record exits from Guide only; other app navigation keeps its existing behavior.
      if (!restoring && isGuideRoute()) history.pushState({ mapsGuidePage: state.page }, '', location.pathname + location.search);
      else if (!restoring && history.state?.mapsGuidePage && history.state.mapsGuidePage !== state.page) history.replaceState({ ...history.state, mapsGuidePage: state.page }, '', location.href);
      return;
    }
    selectSection(selectedSection);
  }
  document.addEventListener('click', e => {
    const link = e.target.closest('.guide-toc a'); if (!link) return;
    e.preventDefault(); history.replaceState({ mapsGuidePage: 'guide' }, '', link.hash);
    selectSection(link.hash.slice(1));
  });
  document.addEventListener('keydown', e => {
    if (!e.target.matches('.guide-toc a') || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); const links = [...document.querySelectorAll('.guide-toc a')], i = links.indexOf(e.target);
    links[e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length].focus();
  });
  window.addEventListener('popstate', e => {
    if (!isGuideRoute() && !e.state?.mapsGuidePage && state.page !== 'guide') return;
    restoring = true; closeModal(); state.page = isGuideRoute() ? 'guide' : e.state?.mapsGuidePage || entryPage;
    selectedSection = isGuideRoute() ? location.hash.slice(1) : '';
    render(); restoring = false;
  });
  window.MAPSGuide = { page, open, afterRender };
  if (isGuideRoute()) {
    state.page = 'guide'; selectedSection = location.hash.slice(1);
    history.replaceState({ ...history.state, mapsGuidePage: 'guide' }, '', location.href); render();
  }
})();
