(() => {
  const marker = config.passedAttribute;
  const cards = config.selectors.join(', ');
  const titles = Object.fromEntries(Object.entries(config.titleSelectors)
    .map(([type, selectors]) => [type, selectors.join(', ')]));
  const stopWords = new Set('a an the for of in on to with'.split(' '));

  function words(text) {
    return text.normalize('NFKC').toLowerCase().replace(/['‘’]/g, '')
      .match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  }

  function queryTerms(query) {
    const all = [...new Set(words(query))];
    const meaningful = all.filter(word => !stopWords.has(word));
    return meaningful.length ? meaningful : all;
  }

  function matches(card, terms) {
    if (!terms.length) return true;
    const title = card.querySelector(card.matches('ytd-channel-renderer') ? titles.channel : titles.default);
    // YouTube often inserts the card before its title. Wait for the metadata update.
    const label = title?.getAttribute('title')?.trim() || title?.textContent?.trim();
    if (!label) return false;

    const primary = new Set(words(label + ' ' + (card.querySelector(config.channelSelector)?.textContent || '')));
    const missing = terms.filter(term => !primary.has(term));
    if (!missing.length) return true;
    const snippet = new Set(words(card.querySelector(config.descriptionSelector)?.textContent || ''));
    const unmatched = missing.filter(term => !snippet.has(term));
    if (unmatched.length > 1) return false;

    // Allow one unfinished word anywhere in the query, but not a substring
    // or a very short prefix (e.g. "re" shouldn't match every review).
    const hasPrefix = (term, field) => [...term].length >= 3 &&
      Array.from(field).some(word => word.startsWith(term));
    const primaryHit = missing.length < terms.length;
    if (!unmatched.length) return primaryHit || terms.some(term => hasPrefix(term, primary));
    const [partial] = unmatched;
    return hasPrefix(partial, primary) || (primaryHit && hasPrefix(partial, snippet));
  }

  let root = null;
  let query = null;
  let terms = [];
  let queued = false;
  const dirty = new Set();
  const observer = new MutationObserver(records => {
    for (const record of records) {
      const target = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      const card = target?.closest(cards);
      if (card) dirty.add(card);
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(cards)) dirty.add(node);
        node.querySelectorAll(cards).forEach(item => dirty.add(item));
      }
    }
    if (dirty.size) schedule();
  });

  function refresh() {
    queued = false;
    const searching = location.pathname === '/results';
    const next = searching ? document.querySelector('ytd-search:not([hidden])') : null;
    const nextQuery = searching ? new URLSearchParams(location.search).get('search_query') || '' : null;
    const reset = next !== root || nextQuery !== query;
    if (root !== next) {
      observer.disconnect();
      root?.querySelectorAll(`[${marker}]`).forEach(card => card.removeAttribute(marker));
      dirty.clear();
      root = next;
      if (root) observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title'] });
    }
    if (query !== nextQuery) {
      query = nextQuery;
      terms = queryTerms(query || '');
    }
    if (root) {
      const candidates = reset ? root.querySelectorAll(cards) : dirty;
      candidates.forEach(card => {
        if (root.contains(card)) card.toggleAttribute(marker, matches(card, terms));
      });
    }
    dirty.clear();
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  // Discovery is separate from card updates: don't scan the page for every mutation.
  new MutationObserver(records => {
    if (location.pathname !== '/results' || (root?.isConnected && !root.hidden)) return;
    schedule();
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('yt-navigate-finish', schedule);
  window.addEventListener('popstate', schedule);
  schedule();
})();
