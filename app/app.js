// DealCourt v2 — board rendering, search, filters and the deal-detail view.
// Plain ES module, no dependencies. The board is the home view (#/); clicking a
// deal opens its detail page (#/deal/<slug>) with the same verdict + evidence.

import { DEALS, META, discountOf, fmt } from './data.js';

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');

const CATEGORIES = [...new Set(DEALS.map((d) => d.category))].sort();
const STORES = [...new Set(DEALS.map((d) => d.store))].sort();
const VERDICTS = ['BUY', 'MAYBE', 'SKIP'];

const state = {
  q: '',
  category: 'All',
  store: 'All',
  verdict: 'All',
  minDiscount: 0,
  sort: 'verdict-first',
};

// Filters are deep-linkable: the board reads them from the URL query on load
// (?verdict=BUY&minDiscount=40) and writes them back on every change, so a
// filtered view can be shared and screenshotted.
function readStateFromURL() {
  const p = new URLSearchParams(location.search);
  if (p.get('q')) state.q = p.get('q');
  if (p.get('category') && CATEGORIES.includes(p.get('category'))) state.category = p.get('category');
  if (p.get('store') && STORES.includes(p.get('store'))) state.store = p.get('store');
  if (p.get('verdict') && VERDICTS.includes(p.get('verdict'))) state.verdict = p.get('verdict');
  if (p.get('minDiscount')) state.minDiscount = Number(p.get('minDiscount')) || 0;
  if (p.get('sort')) state.sort = p.get('sort');
}

function writeStateToURL() {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.category !== 'All') p.set('category', state.category);
  if (state.store !== 'All') p.set('store', state.store);
  if (state.verdict !== 'All') p.set('verdict', state.verdict);
  if (state.minDiscount) p.set('minDiscount', String(state.minDiscount));
  if (state.sort !== 'verdict-first') p.set('sort', state.sort);
  const qs = p.toString();
  history.replaceState(null, '', qs ? '/?' + qs + '#/' : '/#/');
}

function verdictClass(v) {
  return v === 'BUY' ? 'v-buy' : v === 'MAYBE' ? 'v-maybe' : 'v-skip';
}

function dealCard(d) {
  const pct = discountOf(d);
  return `
  <article class="card">
    <a class="card-main" href="#/deal/${d.slug}">
      <div class="card-top">
        <span class="verdict ${verdictClass(d.verdict)}">${d.verdict}</span>
        <span class="pct">−${pct}%</span>
      </div>
      <h3>${d.name}</h3>
      <p class="meta">${d.store} · ${d.category}</p>
      <p class="price"><strong>${fmt(d.price)}</strong> <s>${fmt(d.usual)}</s></p>
      <p class="why">${d.why}</p>
    </a>
    <a class="store-link" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} ↗</a>
  </article>`;
}

function applyFilters(list) {
  const q = state.q.trim().toLowerCase();
  let out = list.filter((d) => {
    if (state.category !== 'All' && d.category !== state.category) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (state.verdict !== 'All' && d.verdict !== state.verdict) return false;
    if (discountOf(d) < state.minDiscount) return false;
    if (q && !(d.name + ' ' + d.store + ' ' + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    // Best verdict first, then biggest discount: the board leads with the
    // deals that are actually worth buying, not the most inflated percent.
    'verdict-first': (a, b) => {
      const rank = { BUY: 0, MAYBE: 1, SKIP: 2 };
      return rank[a.verdict] - rank[b.verdict] || discountOf(b) - discountOf(a);
    },
    'discount-desc': (a, b) => discountOf(b) - discountOf(a),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'name-asc': (a, b) => a.name.localeCompare(b.name),
  }[state.sort];
  return out.sort(by);
}

function option(value, current, label) {
  return `<option value="${value}"${value === current ? ' selected' : ''}>${label ?? value}</option>`;
}

function renderBoard() {
  const counts = {
    BUY: DEALS.filter((d) => d.verdict === 'BUY').length,
    MAYBE: DEALS.filter((d) => d.verdict === 'MAYBE').length,
    SKIP: DEALS.filter((d) => d.verdict === 'SKIP').length,
  };
  const filtered = applyFilters(DEALS);
  app.innerHTML = `
  <header class="hero">
    <p class="kicker">BLACK FRIDAY 2026 · CHECKED ${META.checkedAt.toUpperCase()}</p>
    <h1>DealCourt</h1>
    <p class="tagline">Real Black Friday deals, checked one by one — with a verdict that says
    whether the discount is real, not just what the sticker claims.</p>
    <div class="stats">
      <span><strong>${DEALS.length}</strong> deals checked</span>
      <span class="v-buy"><strong>${counts.BUY}</strong> BUY</span>
      <span class="v-maybe"><strong>${counts.MAYBE}</strong> MAYBE</span>
      <span class="v-skip"><strong>${counts.SKIP}</strong> SKIP</span>
    </div>
  </header>

  <section class="controls" aria-label="Search and filters">
    <input id="q" type="search" placeholder="Search a product, store or category…" value="${state.q}" aria-label="Search deals">
    <select id="f-category" aria-label="Filter by category">
      ${option('All', state.category, 'All categories')}
      ${CATEGORIES.map((c) => option(c, state.category)).join('')}
    </select>
    <select id="f-store" aria-label="Filter by store">
      ${option('All', state.store, 'All stores')}
      ${STORES.map((s) => option(s, state.store)).join('')}
    </select>
    <select id="f-verdict" aria-label="Filter by verdict">
      ${option('All', state.verdict, 'All verdicts')}
      ${VERDICTS.map((v) => option(v, state.verdict)).join('')}
    </select>
    <select id="f-discount" aria-label="Filter by minimum discount">
      ${option(0, state.minDiscount, 'Any discount')}
      ${option(20, state.minDiscount, 'At least 20% off')}
      ${option(40, state.minDiscount, 'At least 40% off')}
      ${option(50, state.minDiscount, 'At least 50% off')}
    </select>
    <select id="f-sort" aria-label="Sort deals">
      ${option('verdict-first', state.sort, 'Best verdict first')}
      ${option('discount-desc', state.sort, 'Biggest discount first')}
      ${option('price-asc', state.sort, 'Lowest price first')}
      ${option('price-desc', state.sort, 'Highest price first')}
      ${option('name-asc', state.sort, 'Name A–Z')}
    </select>
  </section>

  <p class="result-count">${filtered.length} of ${DEALS.length} deals shown</p>
  <main class="grid">
    ${filtered.length ? filtered.map(dealCard).join('') : '<p class="empty">No deals match those filters. Loosen one and try again.</p>'}
  </main>

  <footer class="method">
    <h2>How the verdicts work</h2>
    <p>${META.method}</p>
    <p><strong>Checked:</strong> ${META.checkedAt}. Prices were read 27–28 Nov 2026.</p>
    <p><strong>Sources:</strong> ${META.sources.join('; ')}.</p>
    <p>Store links go to the store page where the price was read. Prices can change or sell out at any time.</p>
  </footer>`;

  $('#q').addEventListener('input', (e) => { state.q = e.target.value; renderBoardKeepFocus('q'); });
  $('#f-category').addEventListener('change', (e) => { state.category = e.target.value; renderBoard(); });
  $('#f-store').addEventListener('change', (e) => { state.store = e.target.value; renderBoard(); });
  $('#f-verdict').addEventListener('change', (e) => { state.verdict = e.target.value; renderBoard(); });
  $('#f-discount').addEventListener('change', (e) => { state.minDiscount = Number(e.target.value); renderBoard(); });
  $('#f-sort').addEventListener('change', (e) => { state.sort = e.target.value; renderBoard(); });
  writeStateToURL();
}

// Re-render after typing without losing the caret in the search box.
function renderBoardKeepFocus(id) {
  const value = state.q;
  const pos = $('#' + id).selectionStart;
  renderBoard();
  const el = $('#' + id);
  el.focus();
  el.setSelectionRange(pos, pos);
  state.q = value;
}

function renderDetail(slug) {
  const d = DEALS.find((x) => x.slug === slug);
  if (!d) {
    app.innerHTML = `<p class="empty">That deal is not on the board. <a href="#/">Back to all deals</a></p>`;
    return;
  }
  const pct = discountOf(d);
  const others = DEALS.filter((x) => x.category === d.category && x.slug !== d.slug).slice(0, 3);
  app.innerHTML = `
  <main class="detail">
    <p><a class="back" href="#/">← All ${DEALS.length} deals</a></p>
    <span class="verdict big ${verdictClass(d.verdict)}">${d.verdict}</span>
    <h1>${d.name}</h1>
    <p class="meta">${d.store} · ${d.category} · checked ${META.checkedAt}</p>
    <p class="price big"><strong>${fmt(d.price)}</strong> <s>${fmt(d.usual)}</s> <span class="pct">−${pct}%</span></p>
    <h2>Why ${d.verdict}</h2>
    <p class="why big">${d.why}</p>
    <h2>Where the price was read</h2>
    <p>${d.source}. Checked ${META.checkedAt}.</p>
    <p><a class="store-link big" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} ↗</a></p>
    ${others.length ? `<h2>More ${d.category}</h2><div class="grid small">${others.map(dealCard).join('')}</div>` : ''}
  </main>`;
}

function route() {
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/deal\/([\w-]+)/);
  if (m) renderDetail(m[1]);
  else renderBoard();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
readStateFromURL();
route();
