// DealCourt — the deal finder. All filtering happens in memory over the
// frozen deals in deals.js: no fetch, no network, no placeholder rows.
// Routes: #/ (the board), #/deal/<id> (same board, one row expanded).
// Query params preset the controls, so a filtered view is shareable:
//   ?q=airpods&category=Electronics&store=Amazon&min=30&sort=discount
//
// window.__shotReady is false while a render is in flight and true once
// the table is on screen, so a screenshot script knows when to capture.

import { deals, CHECKED_DAY } from "./deals.js";

const app = document.getElementById("app");
const VERDICT_RANK = { BUY: 0, MAYBE: 1, SKIP: 2 };

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) =>
  "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pctOff = (d) => Math.round((1 - d.price / d.was) * 100);
const checkedShort = (iso) => {
  const dt = new Date(iso);
  return dt.toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    hour12: false, timeZone: "Asia/Jakarta",
  });
};

function readState() {
  const p = new URLSearchParams(location.search);
  return {
    q: p.get("q") || "",
    category: p.get("category") || "All",
    store: p.get("store") || "All",
    min: Number(p.get("min") || 0),
    sort: p.get("sort") || "verdict",
    verdict: p.get("verdict") || "All",
  };
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter(
    (d) =>
      (state.category === "All" || d.category === state.category) &&
      (state.store === "All" || d.store === state.store) &&
      (state.verdict === "All" || d.verdict === state.verdict) &&
      pctOff(d) >= state.min &&
      (q === "" ||
        `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().includes(q)),
  );
  const by = {
    verdict: (a, b) =>
      VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || pctOff(b) - pctOff(a),
    discount: (a, b) => pctOff(b) - pctOff(a) || a.price - b.price,
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
  };
  return shown.sort(by[state.sort] || by.verdict);
}

function option(value, current, label) {
  return `<option value="${escape(value)}"${value === current ? " selected" : ""}>${escape(label || value)}</option>`;
}

function controls(state, counts) {
  const categories = ["All", ...new Set(deals.map((d) => d.category))];
  const stores = ["All", ...new Set(deals.map((d) => d.store))];
  return `<form id="controls" onsubmit="return false">
    <label>Search <input id="q" type="search" value="${escape(state.q)}" placeholder="AirPods, Dyson, TV…" autocomplete="off"></label>
    <label>Category <select id="category">${categories.map((c) => option(c, state.category)).join("")}</select></label>
    <label>Store <select id="store">${stores.map((s) => option(s, state.store)).join("")}</select></label>
    <label>Verdict <select id="verdict">${["All", "BUY", "MAYBE", "SKIP"].map((v) => option(v, state.verdict)).join("")}</select></label>
    <label>Min. discount <select id="min">${[0, 15, 25, 30, 40, 50].map((m) => option(String(m), String(state.min), m === 0 ? "Any" : m + "%+")).join("")}</select></label>
    <label>Sort <select id="sort">
      ${option("verdict", state.sort, "Best verdict first")}
      ${option("discount", state.sort, "Biggest discount")}
      ${option("low", state.sort, "Lowest price")}
      ${option("high", state.sort, "Highest price")}
    </select></label>
    <button id="reset" type="button">Reset</button>
  </form>
  <p id="summary"><strong>${counts.shown} of ${deals.length} deals</strong> ·
  <span class="v-buy">${counts.BUY} BUY</span> · <span class="v-maybe">${counts.MAYBE} MAYBE</span> ·
  <span class="v-skip">${counts.SKIP} SKIP</span> · Prices checked ${escape(CHECKED_DAY)}, WIB</p>`;
}

function rowHtml(d, expanded) {
  const pct = pctOff(d);
  const cls = d.verdict === "BUY" ? "v-buy" : d.verdict === "MAYBE" ? "v-maybe" : "v-skip";
  const detail = expanded
    ? `<tr class="detail"><td colspan="7">
        <p><strong>Why ${d.verdict}:</strong> ${escape(d.reason)}</p>
        <p><strong>Source:</strong> ${escape(d.source)} · <strong>Checked:</strong> ${escape(checkedShort(d.checked))} WIB</p>
        ${d.note ? `<p><strong>Note:</strong> ${escape(d.note)}</p>` : ""}
        <p><a class="store-link" href="${escape(d.url)}" target="_blank" rel="noopener">Open at ${escape(d.store)} ↗</a>
        <a class="back" href="#/">Close detail</a></p>
      </td></tr>`
    : "";
  return `<tr class="deal${expanded ? " open" : ""}" data-id="${escape(d.id)}">
    <td data-label="Product"><a class="title" href="#/deal/${escape(d.id)}">${escape(d.title)}</a>
      <span class="cat">${escape(d.category)}</span></td>
    <td data-label="Store">${escape(d.store)}</td>
    <td data-label="Sale" class="num"><strong>${usd(d.price)}</strong></td>
    <td data-label="Usual" class="num"><s>${usd(d.was)}</s></td>
    <td data-label="Discount" class="num pct">−${pct}%</td>
    <td data-label="Verdict"><span class="badge ${cls}">${d.verdict}</span></td>
    <td data-label="Checked" class="checked">${escape(checkedShort(d.checked))}</td>
  </tr>${detail}`;
}

function countsOf(shown) {
  return {
    shown: shown.length,
    BUY: shown.filter((d) => d.verdict === "BUY").length,
    MAYBE: shown.filter((d) => d.verdict === "MAYBE").length,
    SKIP: shown.filter((d) => d.verdict === "SKIP").length,
  };
}

function render() {
  window.__shotReady = false;
  const state = readState();
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  const openId = match ? decodeURIComponent(match[1]) : null;
  const shown = applyFilters(state);
  const counts = countsOf(shown);
  const body = shown.length
    ? shown.map((d) => rowHtml(d, d.id === openId)).join("")
    : `<tr><td colspan="7" class="empty">No deal matches these filters. Loosen the discount or clear the search.</td></tr>`;
  app.innerHTML = `
    <p class="lede">Every price on this board was checked at the store on ${escape(CHECKED_DAY)}.
    The verdict says whether it is really a deal: BUY means ≥30% off and at or below
    the category median sale price; MAYBE is 15–29% off; SKIP is under 15% off, or a
    big cut on a big-ticket item. Click a product for the reason, the source and the store link.</p>
    ${controls(state, counts)}
    <div class="table-wrap"><table>
      <thead><tr><th>Product</th><th>Store</th><th>Sale</th><th>Usual</th><th>Discount</th><th>Verdict</th><th>Checked</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    <p class="foot">Prices change fast — check the store link before you buy. Discounts are
    recomputed from the two prices shown, so they always add up. No prices are fetched
    while you browse: the whole board is frozen in this page's own files.</p>`;
  bind(state);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function pushState(state) {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.category !== "All") p.set("category", state.category);
  if (state.store !== "All") p.set("store", state.store);
  if (state.verdict !== "All") p.set("verdict", state.verdict);
  if (state.min) p.set("min", String(state.min));
  if (state.sort !== "verdict") p.set("sort", state.sort);
  const qs = p.toString();
  history.replaceState(null, "", (qs ? "?" + qs : location.pathname) + location.hash);
}

function bind(state) {
  const rerender = () => {
    pushState(state);
    render();
  };
  const q = document.getElementById("q");
  q.addEventListener("input", () => {
    state.q = q.value;
    pushState(state);
    // Live search: re-filter without rebuilding the controls, so focus stays.
    const shown = applyFilters(state);
    const openId = (location.hash.match(/^#\/deal\/([^/?]+)/) || [])[1];
    document.querySelector("tbody").innerHTML = shown.length
      ? shown.map((d) => rowHtml(d, openId && d.id === decodeURIComponent(openId))).join("")
      : `<tr><td colspan="7" class="empty">No deal matches these filters. Loosen the discount or clear the search.</td></tr>`;
    document.getElementById("summary").innerHTML =
      `<strong>${shown.length} of ${deals.length} deals</strong> · ` +
      `<span class="v-buy">${countsOf(shown).BUY} BUY</span> · <span class="v-maybe">${countsOf(shown).MAYBE} MAYBE</span> · ` +
      `<span class="v-skip">${countsOf(shown).SKIP} SKIP</span> · Prices checked ${escape(CHECKED_DAY)}, WIB`;
  });
  for (const id of ["category", "store", "verdict", "min", "sort"]) {
    document.getElementById(id).addEventListener("change", (e) => {
      state[id] = id === "min" ? Number(e.target.value) : e.target.value;
      rerender();
    });
  }
  document.getElementById("reset").addEventListener("click", () => {
    history.replaceState(null, "", location.pathname + "#/");
    render();
  });
}

window.addEventListener("hashchange", render);
render();
