const API = "https://api.dexscreener.com";
let tab = "trending", sortKey = null, tokens = [], listed = [], run = 0;

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const watch = new Set(store.get("watch", []));
const key = t => t.chain + ":" + t.address;

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

// Takes [{chain,address}] and returns market data, best (most liquid) pool per token
async function market(list) {
  const groups = {};
  list.forEach(t => (groups[t.chain] ||= []).push(t.address));
  const calls = [];
  for (const [chain, addrs] of Object.entries(groups))
    for (let i = 0; i < addrs.length; i += 30)
      calls.push(getJSON(`${API}/tokens/v1/${encodeURIComponent(chain)}/${addrs.slice(i, i + 30).map(encodeURIComponent).join(",")}`));
  const pairs = (await Promise.all(calls)).flat();
  return list.map(t => toToken(bestPair(pairs.filter(p =>
    p.chainId === t.chain && p.baseToken.address.toLowerCase() === t.address.toLowerCase())), t)).filter(Boolean);
}
const bestPair = ps => ps.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
function toToken(p, extra = {}) {
  if (!p) return null;
  return {
    ...extra, chain: p.chainId, address: p.baseToken.address, pair: p.pairAddress,
    name: p.baseToken.name, symbol: p.baseToken.symbol, icon: p.info?.imageUrl,
    price: Number(p.priceUsd) || 0, change: p.priceChange?.h24 || 0,
    volume: p.volume?.h24 || 0, liquidity: p.liquidity?.usd || 0, mcap: p.marketCap || p.fdv || 0
  };
}

async function loadListed() {
  if (!db) return [];
  const { data, error } = await db.from("tokens").select("chain,address,website,social")
    .eq("status", "approved").order("created_at", { ascending: false }).limit(150);
  if (error) throw error;
  return data;
}

async function load(quiet) {
  const mine = ++run, q = $("#search").value.trim();
  if (!quiet) { tokens = []; render("Loading…"); }
  try {
    listed = await loadListed().catch(() => listed);
    let result;
    if (q) {
      const d = await getJSON(`${API}/latest/dex/search?q=${encodeURIComponent(q)}`);
      const seen = {};
      (d.pairs || []).forEach(p => (seen[p.chainId + p.baseToken.address] ||= []).push(p));
      result = Object.values(seen).map(ps => toToken(bestPair(ps)));
    } else if (tab === "listed") result = await market(listed);
    else if (tab === "watch") result = await market([...watch].map(k => { const [chain, address] = k.split(":"); return { chain, address }; }));
    else {
      const d = await getJSON(API + (tab === "new" ? "/token-profiles/latest/v1" : "/token-boosts/top/v1"));
      const uniq = new Map(d.map(x => [x.chainId + x.tokenAddress, { chain: x.chainId, address: x.tokenAddress }]));
      result = await market([...uniq.values()].slice(0, 60));
    }
    if (mine !== run) return;
    tokens = result;
    const empty = { listed: db ? "No listed tokens yet." : "Listing is not set up yet.", watch: "Tap ☆ on a token to save it." };
    render(tokens.length ? "" : (!q && empty[tab]) || "Nothing found.");
  } catch {
    if (mine === run) render("Could not load prices. Retrying shortly.");
  }
}

const money = n => n ? "$" + Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n) : "—";
const price = n => !n ? "—" : "$" + (n >= 1 ? n.toLocaleString("en", { maximumFractionDigits: 2 }) : n.toLocaleString("en", { maximumSignificantDigits: 4, maximumFractionDigits: 12 }));

function render(msg = "") {
  $("#status").textContent = msg;
  const list = sortKey ? [...tokens].sort((a, b) => b[sortKey] - a[sortKey]) : tokens;
  const approved = new Set(listed.map(t => t.chain + ":" + t.address.toLowerCase()));
  $("#rows").innerHTML = list.map(t => `
    <tr data-k="${esc(key(t))}">
      <td><button class="star ${watch.has(key(t)) ? "on" : ""}" aria-label="Watch">${watch.has(key(t)) ? "★" : "☆"}</button></td>
      <td class="l"><div class="tok">
        ${safeUrl(t.icon) ? `<img src="${esc(t.icon)}" alt="" loading="lazy">` : `<i></i>`}
        <div><b>${esc(t.symbol)}</b>${approved.has(t.chain + ":" + t.address.toLowerCase()) ? ' <em>listed</em>' : ""}<small>${esc(t.name)} · ${esc(t.chain)}</small></div>
      </div></td>
      <td>${price(t.price)}</td>
      <td class="${t.change >= 0 ? "up" : "down"}">${t.change > 0 ? "+" : ""}${Number(t.change).toFixed(1)}%</td>
      <td>${money(t.volume)}</td><td class="wide">${money(t.liquidity)}</td><td class="wide">${money(t.mcap)}</td>
    </tr>`).join("");
}

$("#rows").onclick = e => {
  const row = e.target.closest("tr"); if (!row) return;
  const t = tokens.find(x => key(x) === row.dataset.k);
  if (e.target.closest(".star")) {
    watch.has(key(t)) ? watch.delete(key(t)) : watch.add(key(t));
    store.set("watch", [...watch]); return render($("#status").textContent);
  }
  const info = listed.find(x => x.chain === t.chain && x.address.toLowerCase() === t.address.toLowerCase()) || {};
  $("#dTitle").textContent = `${t.symbol} · ${t.name}`;
  $("#dAddr").textContent = t.address;
  $("#dLinks").innerHTML = [["Website", info.website], ["Community", info.social]]
    .filter(l => safeUrl(l[1])).map(l => `<a href="${esc(l[1])}" target="_blank" rel="noopener nofollow">${l[0]}</a>`).join("");
  $("#chart").src = `https://dexscreener.com/${encodeURIComponent(t.chain)}/${encodeURIComponent(t.pair)}?embed=1&theme=dark&info=0`;
  $("#detail").showModal();
};
$("#detail").onclose = () => $("#chart").src = "about:blank";
$("#copy").onclick = () => navigator.clipboard.writeText($("#dAddr").textContent).then(() => { $("#copy").textContent = "Copied"; setTimeout(() => $("#copy").textContent = "Copy", 1500); });
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());

$("#tabs").onclick = e => {
  if (!e.target.dataset.tab) return;
  tab = e.target.dataset.tab; sortKey = null; $("#search").value = "";
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b === e.target));
  load();
};
document.querySelectorAll("[data-sort]").forEach(h => h.onclick = () => { sortKey = h.dataset.sort; render($("#status").textContent); });
let typing;
$("#search").oninput = () => { clearTimeout(typing); typing = setTimeout(load, 400); };

$("#openList").onclick = () => { $("#formMsg").textContent = ""; $("#listForm").showModal(); };
$("#listForm form").onsubmit = async e => {
  e.preventDefault();
  const form = e.target, msg = $("#formMsg"), f = Object.fromEntries(new FormData(form));
  f.address = f.address.trim();
  const ok = f.chain === "solana" ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(f.address) : /^0x[0-9a-fA-F]{40}$/.test(f.address);
  if (!ok) return msg.textContent = "That address does not match the chain.";
  if (!db) return msg.textContent = "Listing is not set up yet.";
  msg.textContent = "Sending…";
  const { error } = await db.from("tokens").insert({ chain: f.chain, address: f.address, website: f.website || null, social: f.social || null });
  if (error) return msg.textContent = error.code === "23505" ? "This token was already submitted." : "Could not submit. Try again.";
  form.reset(); msg.textContent = "Received. It will show after approval.";
};

// Visitor counting: a random id per browser, no personal data
if (db) {
  let id = store.get("vid", null);
  if (!id) { id = crypto.randomUUID(); store.set("vid", id); }
  db.rpc("log_visit", { v: id }).then(() => {});
  const room = db.channel("online", { config: { presence: { key: id } } });
  room.subscribe(s => { if (s === "SUBSCRIBED") room.track({}); });
}

load();
setInterval(() => { if (!document.hidden && !$("#search").value) load(true); }, 30000);
