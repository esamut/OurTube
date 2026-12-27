// Pure matching rules, shared by the content script and the regression tests.
const searchMatcher = (() => {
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

  function matches(title, channel, description, terms) {
    if (!terms.length) return true;
    // YouTube can insert a card before its metadata arrives.
    if (!title.trim()) return false;
    const primary = new Set(words(title + ' ' + channel));
    const missing = terms.filter(term => !primary.has(term));
    if (!missing.length) return true;
    const snippet = new Set(words(description));
    const unmatched = missing.filter(term => !snippet.has(term));
    if (unmatched.length > 1) return false;

    // At most one unfinished word, never a substring or a short prefix.
    const hasPrefix = (term, field) => [...term].length >= 3 &&
      Array.from(field).some(word => word.startsWith(term));
    const primaryHit = missing.length < terms.length;
    if (!unmatched.length) return primaryHit || terms.some(term => hasPrefix(term, primary));
    const [partial] = unmatched;
    return hasPrefix(partial, primary) || (primaryHit && hasPrefix(partial, snippet));
  }

  return { queryTerms, matches };
})();
