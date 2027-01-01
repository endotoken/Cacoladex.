const say = t => $("#msg").textContent = t;
let room;

function card(t) {
  const link = (u, n) => safeUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>` : "";
  return `<div class="card" data-id="${esc(t.id)}">
    <b>${esc(t.chain)}</b><code>${esc(t.address)}</code>
    <div class="bar">
      <a href="https://dexscreener.com/search?q=${encodeURIComponent(t.address)}" target="_blank" rel="noopener">Check token</a>
      ${link(t.website, "Website")}${link(t.social, "Social")}
    </div>
    <div class="bar">${t.status === "pending" ? '<button class="primary" data-do="approve">Approve</button>' : ""}<button data-do="delete">Delete</button></div>
  </div>`;
}

async function refresh() {
  const [list, stats] = await Promise.all([
    db.from("tokens").select("*").order("created_at", { ascending: false }),
    db.rpc("admin_stats")
  ]);
  if (list.error || stats.error) return say("This account is not an admin. Check step 4 in README.");
  say("");
  for (const s of ["pending", "approved"])
    $("#" + s).innerHTML = list.data.filter(t => t.status === s).map(card).join("") || '<p class="muted">None.</p>';
  $("#sToday").textContent = stats.data.today;
  $("#sWeek").textContent = stats.data.week;
  $("#sTotal").textContent = stats.data.total;
}

async function start() {
  const { data } = await db.auth.getSession();
  $("#login").hidden = !!data.session;
  $("#panel").hidden = !data.session;
  if (!data.session) return;
  await refresh();
  if (!room) {
    room = db.channel("online");
    room.on("presence", { event: "sync" }, () => $("#sOnline").textContent = Object.keys(room.presenceState()).length).subscribe();
  }
}

$("#login").onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));
  if (error) return say("Wrong email or password.");
  start();
};
$("#logout").onclick = async () => { await db.auth.signOut(); location.reload(); };
$("#panel").onclick = async e => {
  const action = e.target.dataset.do; if (!action) return;
  const id = e.target.closest(".card").dataset.id;
  if (action === "delete" && !confirm("Delete this token?")) return;
  const q = db.from("tokens");
  const { error } = await (action === "approve" ? q.update({ status: "approved" }) : q.delete()).eq("id", id);
  if (error) return say("Action failed.");
  refresh();
};

if (db) { start(); setInterval(() => { if (!$("#panel").hidden) refresh(); }, 30000); }
else { say("Fill in config.js first (see README)."); $("#login").hidden = true; }
