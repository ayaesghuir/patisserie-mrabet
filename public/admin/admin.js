// Dashboard d'administration — Pâtisserie Mrabet
import { isConfigured, cloudinary, cloudinaryReady } from "../js/firebase-config.js";
import { DEFAULT_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, ORDER_TYPES, ORDER_STATUSES } from "../js/demo-data.js";

const DEMO = !isConfigured || new URLSearchParams(location.search).has("demo");
const fb = DEMO ? await import("../js/mock-fb.js") : await import("../js/fb.js");
if (DEMO) fb.seedIfEmpty({ settings: DEFAULT_SETTINGS, categories: DEFAULT_CATEGORIES, products: DEFAULT_PRODUCTS });

/* ======================= utilitaires ======================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return ymd(d); };
const tsDate = v => v?.toDate ? v.toDate() : v instanceof Date ? v : v ? new Date(v) : null;
const fmtDate = s => s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "—";
const fmtLong = s => s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";
const fmtDT = d => d ? d.toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const num = v => v === "" || v == null || isNaN(Number(v)) ? null : Number(v);
const money = n => n == null ? "—" : Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 3 }) + " DT";
const imgSrc = u => !u ? "" : /^(https?:|data:|blob:)/.test(u) ? u : "../" + u;
const ST = Object.fromEntries(ORDER_STATUSES.map(s => [s.id, s]));
const stPill = id => { const s = ST[id] || ST.nouvelle; return `<span class="status" style="--c:${s.color}">${esc(s.label)}</span>`; };
const DONE = ["livree", "annulee"];
const phoneDigits = p => { let d = String(p || "").replace(/\D/g, ""); if (d.length === 8) d = "216" + d; return d; };
const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const ICON = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>'
};

function toast(msg, kind = "") {
  const t = document.createElement("div"); t.className = "toast " + kind; t.textContent = msg;
  $("#toasts").appendChild(t); setTimeout(() => t.remove(), 3800);
}
function openLink(url) { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
function download(name, text, type = "text/csv;charset=utf-8") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csv = rows => rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
function beep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, .18].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = i ? 1320 : 880; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, ac.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .16);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .18); });
  } catch {}
}

/* ---------- modal & confirmation ---------- */
function modal(html, { size = "" } = {}) {
  const w = $("#modalWrap"), m = $("#modal");
  m.className = "modal " + size; m.innerHTML = html; w.hidden = false;
  setTimeout(() => $("input,select,textarea,button", m)?.focus(), 50);
  return m;
}
function closeModal() { $("#modalWrap").hidden = true; $("#modal").innerHTML = ""; }
$("#modalWrap").addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
function confirmBox(title, text, okLabel = "Confirmer", danger = true) {
  return new Promise(res => {
    const m = modal(`<div class="m-head"><h2>${esc(title)}</h2></div><div class="m-body"><p>${esc(text)}</p></div>
      <div class="m-foot"><button class="btn" data-no>Annuler</button><button class="btn ${danger ? "danger" : "primary"}" data-ok>${esc(okLabel)}</button></div>`, { size: "sm" });
    $("[data-ok]", m).onclick = () => { closeModal(); res(true); };
    $("[data-no]", m).onclick = () => { closeModal(); res(false); };
  });
}
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#modalWrap").hidden) closeModal(); else if (!$("#drawerWrap").hidden) closeDrawer();
});

/* ======================= état ======================= */
const state = { user: null, settings: { ...DEFAULT_SETTINGS }, cats: [], prods: [], orders: [], ready: { o: false, p: false, c: false } };
let unsubs = [], knownOrders = null;
const col = n => fb.collection(fb.db, n);
const dref = (n, id) => fb.doc(fb.db, n, id);

/* ======================= authentification ======================= */
if (DEMO) {
  $("#cfgWarn").hidden = isConfigured;
  $("#cfgWarn").innerHTML = 'Mode démo : Firebase n\'est pas encore configuré. Connectez-vous avec n\'importe quel e-mail et un mot de passe de 4 caractères ou plus pour découvrir le dashboard.';
  $("#demoBar").hidden = false;
}
$("#pwToggle").onclick = () => { const i = $("#lPass"); i.type = i.type === "password" ? "text" : "password"; };
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#lEmail").value.trim(), pass = $("#lPass").value;
  $("#lErr").textContent = "";
  if (!email || !pass) { $("#lErr").textContent = "Saisissez votre e-mail et votre mot de passe."; return; }
  $("#lBtn").disabled = true; $("#lBtn").textContent = "Connexion…";
  try { await fb.signInWithEmailAndPassword(fb.auth, email, pass); }
  catch (err) {
    const c = err.code || "";
    $("#lErr").textContent = c.includes("too-many") ? "Trop de tentatives, réessayez dans quelques minutes."
      : c.includes("network") ? "Pas de connexion Internet." : "E-mail ou mot de passe incorrect.";
  } finally { $("#lBtn").disabled = false; $("#lBtn").textContent = "Se connecter"; }
});
$("#lReset").onclick = async () => {
  const email = $("#lEmail").value.trim();
  if (!email) { $("#lErr").textContent = "Saisissez d'abord votre e-mail ci-dessus."; return; }
  try { await fb.sendPasswordResetEmail(fb.auth, email); toast("E-mail de réinitialisation envoyé à " + email); }
  catch { $("#lErr").textContent = "Impossible d'envoyer l'e-mail. Vérifiez l'adresse."; }
};
$("#logout").onclick = () => fb.signOut(fb.auth);

fb.onAuthStateChanged(fb.auth, async user => {
  unsubs.forEach(u => u()); unsubs = []; knownOrders = null;
  if (!user) { $("#app").hidden = true; $("#login").hidden = false; return; }
  try {
    const u = await fb.getDoc(dref("admins", user.uid));
    if (!u.exists()) {
      await fb.signOut(fb.auth);
      $("#lErr").textContent = "Ce compte n'a pas les droits administrateur.";
      return;
    }
    state.user = { ...user, name: u.data().name || user.email };
  } catch (err) {
    console.error(err); await fb.signOut(fb.auth);
    $("#lErr").textContent = "Accès refusé. Vérifiez les règles Firestore et le document admins/" + user.uid + ".";
    return;
  }
  $("#login").hidden = true; $("#app").hidden = false;
  $("#meName").textContent = state.user.name; $("#meEmail").textContent = user.email || "";
  $("#meAvatar").textContent = (state.user.name || "A").trim()[0].toUpperCase();
  startListeners();
  route();
});

function startListeners() {
  unsubs.push(fb.onSnapshot(dref("settings", "site"), s => { state.settings = { ...DEFAULT_SETTINGS, ...(s.exists() ? s.data() : {}) }; if (view === "parametres" && !dirtySettings) render(); }, onErr));
  unsubs.push(fb.onSnapshot(fb.query(col("categories"), fb.orderBy("order")), s => { state.cats = s.docs.map(d => ({ id: d.id, ...d.data() })); state.ready.c = true; rerender(["categories", "produits", "dashboard"]); }, onErr));
  unsubs.push(fb.onSnapshot(fb.query(col("products"), fb.orderBy("order")), s => { state.prods = s.docs.map(d => ({ id: d.id, ...d.data() })); state.ready.p = true; rerender(["produits", "categories", "dashboard"]); }, onErr));
  unsubs.push(fb.onSnapshot(fb.query(col("orders"), fb.orderBy("createdAt", "desc"), fb.limit(2000)), s => {
    state.orders = s.docs.map(d => ({ id: d.id, ...d.data() }));
    state.ready.o = true;
    detectNew(); updateBadge();
    rerender(["dashboard", "commandes", "calendrier", "clients"]);
  }, onErr));
}
function onErr(err) { console.error(err); toast("Erreur de chargement : " + (err.code || err.message), "err"); }

function detectNew() {
  const ids = new Set(state.orders.map(o => o.id));
  if (knownOrders) {
    const fresh = state.orders.filter(o => !knownOrders.has(o.id) && o.status === "nouvelle" && o.source !== "admin");
    fresh.forEach(o => {
      toast(`🎂 Nouvelle commande ${o.ref || ""} — ${o.name || ""}`, "gold");
      try { if (Notification.permission === "granted") new Notification("Nouvelle commande Mrabet", { body: `${o.name} · ${o.type} · ${fmtDate(o.dueDate)}` }); } catch {}
    });
    if (fresh.length) beep();
  }
  knownOrders = ids;
}
function updateBadge() {
  const n = state.orders.filter(o => o.status === "nouvelle").length;
  $("#newBadge").hidden = !n; $("#newBadge").textContent = n;
  document.title = (n ? `(${n}) ` : "") + "Mrabet · Administration";
}

/* ======================= routeur ======================= */
const VIEWS = {
  dashboard: ["Tableau de bord", viewDashboard], commandes: ["Commandes", viewOrders], calendrier: ["Calendrier", viewCalendar],
  produits: ["Produits", viewProducts], categories: ["Catégories", viewCategories], clients: ["Clients", viewClients], parametres: ["Paramètres", viewSettings]
};
let view = "dashboard", dirtySettings = false;
function route() {
  const v = location.hash.slice(1);
  view = VIEWS[v] ? v : "dashboard";
  dirtySettings = false;
  $$("#menu a").forEach(a => a.classList.toggle("on", a.dataset.v === view));
  closeSide(); render(); window.scrollTo(0, 0);
}
function render() {
  const [title, fn] = VIEWS[view];
  $("#vTitle").textContent = title; $("#vSub").textContent = ""; $("#topActions").innerHTML = "";
  fn();
}
function rerender(views) { if (!$("#app").hidden && views.includes(view)) render(); }
addEventListener("hashchange", route);
$("#burger").onclick = () => { $("#side").classList.add("open"); $("#scrim").classList.add("on"); };
$("#scrim").onclick = closeSide;
function closeSide() { $("#side").classList.remove("open"); $("#scrim").classList.remove("on"); }
const actions = html => { $("#topActions").innerHTML = html; };

/* ======================= TABLEAU DE BORD ======================= */
function viewDashboard() {
  const t = today(), now = new Date(), O = state.orders;
  const hello = now.getHours() < 18 ? "Bonjour" : "Bonsoir";
  $("#vSub").textContent = `${hello} ${state.user?.name || ""} · ${now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`;
  actions(`<button class="btn primary" id="aNew">${ICON.plus}Nouvelle commande</button>`);
  $("#aNew").onclick = () => orderForm();

  const active = O.filter(o => !DONE.includes(o.status));
  const nNew = O.filter(o => o.status === "nouvelle").length;
  const dueToday = active.filter(o => o.dueDate === t);
  const late = active.filter(o => o.dueDate && o.dueDate < t);
  const since = Date.now() - 30 * 864e5;
  const month = O.filter(o => { const d = tsDate(o.createdAt); return d && d.getTime() >= since; });
  const paid = month.filter(o => o.status !== "annulee" && num(o.total) != null);
  const ca = paid.reduce((s, o) => s + num(o.total), 0);
  const basket = paid.length ? ca / paid.length : null;
  const days = [...Array(14)].map((_, i) => addDays(t, i - 13));
  const perDay = days.map(d => O.filter(o => { const c = tsDate(o.createdAt); return c && ymd(c) === d; }).length);
  const max = Math.max(1, ...perDay);
  const byType = {}; month.forEach(o => byType[o.type || "Autre"] = (byType[o.type || "Autre"] || 0) + 1);
  const types = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  const tmax = Math.max(1, ...types.map(x => x[1]));
  const upcoming = active.filter(o => o.dueDate >= t && o.dueDate <= addDays(t, 7)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 8);
  const recent = O.slice(0, 6);

  $("#view").innerHTML = `
    <div class="kpis">
      <a class="kpi hl" href="#commandes" data-st="nouvelle" style="text-decoration:none"><span>À traiter</span><b>${nNew}</b><small>nouvelles commandes à confirmer</small></a>
      <div class="kpi"><span>Commandes · 30 jours</span><b>${month.length}</b><small>${dueToday.length} pour aujourd'hui${late.length ? ` · <span class="tag late">${late.length} en retard</span>` : ""}</small></div>
      <div class="kpi"><span>Chiffre · 30 jours</span><b>${money(Math.round(ca))}</b><small>commandes non annulées avec montant</small></div>
      <div class="kpi"><span>Panier moyen</span><b>${money(basket == null ? null : Math.round(basket))}</b><small>sur ${paid.length} commande${paid.length > 1 ? "s" : ""} chiffrée${paid.length > 1 ? "s" : ""}</small></div>
    </div>
    <div class="dash">
      <div class="col">
        <div class="panel"><h3>Commandes reçues · 14 derniers jours</h3>
          <div class="bars">${days.map((d, i) => `<div><i class="${d === t ? "today" : ""}" style="height:${perDay[i] / max * 100}%">${perDay[i] ? `<b>${perDay[i]}</b>` : ""}</i><small>${new Date(d + "T12:00").getDate()}</small></div>`).join("")}</div>
        </div>
        <div class="panel"><h3>Dernières commandes <a class="btn sm" href="#commandes">Tout voir</a></h3>
          ${recent.length ? `<div class="tbl-wrap" style="box-shadow:none"><table class="stack compact"><tbody>${recent.map(rowHtml).join("")}</tbody></table></div>` : empty("Aucune commande pour l'instant", "Les commandes passées sur le site apparaîtront ici en temps réel.")}
        </div>
      </div>
      <div class="col">
        <div class="panel"><h3>À préparer · 7 jours</h3>
          ${upcoming.length ? `<div class="mini-list">${upcoming.map(miniHtml).join("")}</div>` : empty("Rien de prévu", "Aucune commande à venir.")}
        </div>
        <div class="panel"><h3>Par occasion · 30 jours</h3>
          ${types.length ? types.map(([k, v]) => `<div class="hbar"><div class="t"><span>${esc(k)}</span><i style="width:${v / tmax * 100}%"></i></div><b>${v}</b></div>`).join("") : '<p class="muted">Pas encore de données.</p>'}
        </div>
        <div class="panel"><h3>Vitrine</h3>
          <div class="hbar"><div class="t"><span>Produits visibles sur le site</span></div><b>${state.prods.filter(p => p.visible !== false).length}</b></div>
          <div class="hbar"><div class="t"><span>Produits masqués</span></div><b>${state.prods.filter(p => p.visible === false).length}</b></div>
          <div class="hbar"><div class="t"><span>Commandes en ligne</span></div><b>${state.settings.ordersOpen !== false ? "✅" : "⛔"}</b></div>
        </div>
      </div>
    </div>`;
  $(".kpi.hl").onclick = () => { orderFilter.st = "nouvelle"; };
  bindRows($("#view"));
}
const empty = (t, s) => `<div class="empty"><b>${esc(t)}</b>${esc(s)}</div>`;
function dueTag(o) {
  if (!o.dueDate) return "";
  const t = today();
  if (!DONE.includes(o.status) && o.dueDate < t) return '<span class="tag late">En retard</span>';
  if (o.dueDate === t) return '<span class="tag today">Aujourd\'hui</span>';
  if (o.dueDate === addDays(t, 1)) return '<span class="tag">Demain</span>';
  return "";
}
function rowHtml(o) {
  return `<tr class="click" data-o="${esc(o.id)}">
    <td><b>${esc(o.name || "—")}</b><small>${o.number ? "N° " + o.number : esc(o.ref || "")}</small></td>
    <td class="hide-m">${esc(o.type || "")}<small>${esc(o.product || (o.persons ? o.persons + " pers." : ""))}</small></td>
    <td class="nowrap">${fmtDate(o.dueDate)} ${dueTag(o)}</td>
    <td class="num">${money(num(o.total))}</td>
    <td>${stPill(o.status)}</td></tr>`;
}
function miniHtml(o) {
  const d = new Date(o.dueDate + "T12:00");
  return `<div class="mini" data-o="${esc(o.id)}"><div class="d"><b>${d.getDate()}</b><small>${d.toLocaleDateString("fr-FR", { month: "short" })}</small></div>
    <div class="x"><b>${esc(o.name)} · ${esc(o.type)}</b><small>${esc(o.persons ? o.persons + " pers. · " : "")}${esc(o.mode || "")}</small></div>${stPill(o.status)}</div>`;
}
function bindRows(root) { $$("[data-o]", root).forEach(r => r.addEventListener("click", () => openOrder(r.dataset.o))); }

/* ======================= COMMANDES ======================= */
const orderFilter = { st: "actives", q: "", when: "all" };
function filteredOrders() {
  const t = today(), wk = addDays(t, 7), q = orderFilter.q.toLowerCase();
  return state.orders.filter(o => {
    if (orderFilter.st === "actives" && DONE.includes(o.status)) return false;
    if (!["actives", "toutes"].includes(orderFilter.st) && o.status !== orderFilter.st) return false;
    if (orderFilter.when === "today" && o.dueDate !== t) return false;
    if (orderFilter.when === "tomorrow" && o.dueDate !== addDays(t, 1)) return false;
    if (orderFilter.when === "week" && !(o.dueDate >= t && o.dueDate <= wk)) return false;
    if (orderFilter.when === "late" && !(o.dueDate && o.dueDate < t && !DONE.includes(o.status))) return false;
    if (q && ![o.name, o.phone, o.ref, o.number, o.type, o.product, o.details].join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
}
function viewOrders() {
  actions(`<button class="btn" id="aCsv">${ICON.dl}Exporter</button><button class="btn primary" id="aNew">${ICON.plus}Nouvelle commande</button>`);
  $("#aNew").onclick = () => orderForm();
  $("#aCsv").onclick = () => exportOrders(filteredOrders());
  const count = id => id === "actives" ? state.orders.filter(o => !DONE.includes(o.status)).length : id === "toutes" ? state.orders.length : state.orders.filter(o => o.status === id).length;
  const segs = [["actives", "En cours"], ...ORDER_STATUSES.map(s => [s.id, s.label]), ["toutes", "Toutes"]];
  const list = filteredOrders();
  $("#vSub").textContent = `${list.length} commande${list.length > 1 ? "s" : ""}`;
  $("#view").innerHTML = `
    <div class="seg" id="segSt">${segs.map(([id, l]) => `<button data-s="${id}" class="${orderFilter.st === id ? "on" : ""}">${esc(l)} <em>${count(id)}</em></button>`).join("")}</div>
    <div class="toolbar">
      <label class="search">${ICON.search}<input type="search" id="oq" placeholder="Rechercher nom, téléphone, réf…" value="${esc(orderFilter.q)}" aria-label="Rechercher"></label>
      <select id="ow" aria-label="Date"><option value="all">Toutes les dates</option><option value="today">Pour aujourd'hui</option><option value="tomorrow">Pour demain</option><option value="week">7 prochains jours</option><option value="late">En retard</option></select>
    </div>
    <div class="tbl-wrap">${list.length ? `<table class="stack"><thead><tr><th>Client</th><th>Commande</th><th>Pour le</th><th style="text-align:right">Montant</th><th>Statut</th></tr></thead><tbody>${list.map(rowHtml).join("")}</tbody></table>`
      : empty(state.ready.o ? "Aucune commande" : "Chargement…", state.ready.o ? "Aucune commande ne correspond à ces filtres." : "")}</div>`;
  $("#ow").value = orderFilter.when;
  $$("#segSt button").forEach(b => b.onclick = () => { orderFilter.st = b.dataset.s; render(); });
  $("#ow").onchange = e => { orderFilter.when = e.target.value; render(); };
  const oq = $("#oq"); let tm;
  oq.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { orderFilter.q = oq.value; render(); const n = $("#oq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
  bindRows($("#view"));
}
function exportOrders(list) {
  const rows = [["N°", "Créée le", "Pour le", "Client", "Téléphone", "Type", "Produit", "Personnes", "Mode", "Adresse", "Détails", "Statut", "Montant (DT)", "Acompte (DT)", "Note interne", "Source"]];
  list.forEach(o => rows.push([o.number ?? o.ref, fmtDT(tsDate(o.createdAt)), o.dueDate, o.name, o.phone, o.type, o.product, o.persons, o.mode, o.address, o.details, ST[o.status]?.label, o.total, o.deposit, o.internalNote, o.source]));
  download(`commandes-mrabet-${today()}.csv`, csv(rows));
}

/* ---------- fiche commande (tiroir) ---------- */
let openId = null;
function closeDrawer() { $("#drawerWrap").hidden = true; openId = null; }
$("#drawerWrap").addEventListener("click", e => { if (e.target.closest("[data-close]")) closeDrawer(); });
function openOrder(id) {
  const o = state.orders.find(x => x.id === id); if (!o) return;
  openId = id;
  const restant = num(o.total) != null ? num(o.total) - (num(o.deposit) || 0) : null;
  const dr = $("#drawer");
  dr.innerHTML = `
    <div class="dr-head"><div><p class="muted" style="font-size:.8rem">${o.number ? "N° " + o.number : esc(o.ref || "")} · ${o.source === "admin" ? "saisie admin" : "site web"} · ${fmtDT(tsDate(o.createdAt))}</p>
      <h2 id="drawerTitle">${esc(o.name || "Client")}</h2><div style="margin-top:.4rem">${stPill(o.status)} ${dueTag(o)}</div></div>
      <div class="acts"><button class="icon-btn" id="dDel" aria-label="Supprimer la commande" title="Supprimer">${ICON.trash}</button><button class="icon-btn" data-close aria-label="Fermer">${ICON.close}</button></div></div>
    <div class="dr-body">
      <div><p class="sec-t">Statut</p><div class="stsel" id="stsel">${ORDER_STATUSES.map(s => `<button data-s="${s.id}" style="--c:${s.color}" class="${o.status === s.id ? "on" : ""}">${esc(s.label)}</button>`).join("")}</div></div>
      <div class="facts">
        <div><span>Type</span><b>${esc(o.type || "—")}</b></div>
        <div><span>Pour le</span><b>${esc(fmtLong(o.dueDate) || "—")}</b></div>
        ${o.product ? `<div class="full"><span>Produit</span><b>${esc(o.product)}</b></div>` : ""}
        <div><span>Personnes</span><b>${esc(o.persons ?? "—")}</b></div>
        <div><span>Retrait</span><b>${esc(o.mode || "—")}</b></div>
        ${o.address ? `<div class="full"><span>Adresse</span><b>${esc(o.address)}</b></div>` : ""}
        <div class="full"><span>Téléphone</span><b>${esc(o.phone || "—")}</b></div>
        ${o.details ? `<div class="full"><span>Détails du client</span><b style="font-weight:500">${esc(o.details)}</b></div>` : ""}
      </div>
      <div><p class="sec-t">Suivi interne</p>
        <div class="grid2">
          <label class="fl"><span>Montant total (DT)</span><input type="number" min="0" step="0.001" id="dTotal" value="${esc(o.total ?? "")}"></label>
          <label class="fl"><span>Acompte reçu (DT)</span><input type="number" min="0" step="0.001" id="dDep" value="${esc(o.deposit ?? "")}"></label>
        </div>
        <label class="fl"><span>Date de la commande</span><input type="date" id="dDue" value="${esc(o.dueDate || "")}"></label>
        <label class="fl"><span>Note interne (non visible par le client)</span><textarea id="dNote">${esc(o.internalNote || "")}</textarea></label>
        <p class="muted" style="font-size:.85rem">Reste à payer : <b id="dRest">${money(restant)}</b></p>
      </div>
    </div>
    <div class="dr-foot">
      <button class="btn primary" id="dSave">Enregistrer</button>
      <button class="btn wa" id="dWa">${ICON.wa}WhatsApp</button>
      <a class="btn" href="tel:+${phoneDigits(o.phone)}">${ICON.phone}Appeler</a>
      <button class="btn" id="dPrint">${ICON.print}Bon</button>
    </div>`;
  $("#drawerWrap").hidden = false;
  const upd = () => { const t = num($("#dTotal").value); $("#dRest").textContent = money(t != null ? t - (num($("#dDep").value) || 0) : null); };
  $("#dTotal").oninput = upd; $("#dDep").oninput = upd;
  $$("#stsel button").forEach(b => b.onclick = async () => {
    try {
      await fb.updateDoc(dref("orders", id), { status: b.dataset.s, ["statusAt." + b.dataset.s]: fb.serverTimestamp(), updatedAt: fb.serverTimestamp() });
      $$("#stsel button").forEach(x => x.classList.toggle("on", x === b));
      toast("Statut : " + ST[b.dataset.s].label);
      if (["confirmee", "prete"].includes(b.dataset.s) && o.phone) {
        if (await confirmBox("Prévenir le client ?", `Envoyer un message WhatsApp à ${o.name} pour lui dire que sa commande est « ${ST[b.dataset.s].label.toLowerCase()} » ?`, "Ouvrir WhatsApp", false)) waClient({ ...o, status: b.dataset.s });
      }
    } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  });
  $("#dSave").onclick = async () => {
    try {
      await fb.updateDoc(dref("orders", id), { total: num($("#dTotal").value), deposit: num($("#dDep").value), dueDate: $("#dDue").value, internalNote: $("#dNote").value.trim(), updatedAt: fb.serverTimestamp() });
      toast("Commande enregistrée ✓");
    } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  };
  $("#dWa").onclick = () => waClient(state.orders.find(x => x.id === id) || o);
  $("#dPrint").onclick = () => printTicket(state.orders.find(x => x.id === id) || o);
  $("#dDel").onclick = async () => {
    if (!await confirmBox("Supprimer la commande ?", `La commande ${o.ref || ""} de ${o.name} sera définitivement supprimée.`, "Supprimer")) return;
    try { await fb.deleteDoc(dref("orders", id)); closeDrawer(); toast("Commande supprimée"); } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  };
}
function waClient(o) {
  const shop = state.settings.shopName || "Pâtisserie Mrabet", d = fmtLong(o.dueDate);
  const money2 = num(o.total) != null ? ` Total : ${money(num(o.total))}${num(o.deposit) ? `, acompte reçu : ${money(num(o.deposit))}` : ""}.` : "";
  const msg = {
    confirmee: `Bonjour ${o.name}, votre commande ${o.ref || ""} chez ${shop} est confirmée${d ? " pour le " + d : ""}.${money2} Merci pour votre confiance !`,
    preparation: `Bonjour ${o.name}, votre commande ${o.ref || ""} est en cours de préparation chez ${shop}. 🎂`,
    prete: o.mode?.startsWith("Livraison") ? `Bonjour ${o.name}, votre commande ${o.ref || ""} est prête et part en livraison. À tout de suite !` : `Bonjour ${o.name}, votre commande ${o.ref || ""} est prête ! Vous pouvez passer la récupérer chez ${shop}.`,
    annulee: `Bonjour ${o.name}, nous sommes désolés : votre commande ${o.ref || ""} ne peut pas être honorée. Contactez-nous pour en parler.`
  }[o.status] || `Bonjour ${o.name}, c'est ${shop} au sujet de votre commande ${o.ref || ""}.`;
  openLink(`https://wa.me/${phoneDigits(o.phone)}?text=${encodeURIComponent(msg)}`);
}
function printTicket(o) {
  const s = state.settings;
  $("#printArea").innerHTML = `<h2>${esc(s.shopName)}</h2><p class="c">${esc(s.address)}<br>${esc(s.phone1)}${s.phone2 ? " · " + esc(s.phone2) : ""}</p><hr>
    <p class="c"><b>BON DE COMMANDE ${esc(o.ref || "")}</b><br>${fmtDT(tsDate(o.createdAt))}</p><hr>
    <table><tr><td>Client</td><td>${esc(o.name)}</td></tr><tr><td>Tél.</td><td>${esc(o.phone)}</td></tr>
    <tr><td>Pour le</td><td>${esc(fmtLong(o.dueDate))}</td></tr><tr><td>Type</td><td>${esc(o.type)}</td></tr>
    ${o.product ? `<tr><td>Produit</td><td>${esc(o.product)}</td></tr>` : ""}<tr><td>Personnes</td><td>${esc(o.persons ?? "—")}</td></tr>
    <tr><td>Mode</td><td>${esc(o.mode)}</td></tr>${o.address ? `<tr><td>Adresse</td><td>${esc(o.address)}</td></tr>` : ""}</table>
    ${o.details ? `<hr><p>${esc(o.details)}</p>` : ""}<hr>
    <table><tr><td>Total</td><td><b>${money(num(o.total))}</b></td></tr><tr><td>Acompte</td><td>${money(num(o.deposit))}</td></tr>
    <tr><td>Reste</td><td><b>${money(num(o.total) != null ? num(o.total) - (num(o.deposit) || 0) : null)}</b></td></tr></table><hr><p class="c">Merci et à bientôt !</p>`;
  window.print();
}

/* ---------- nouvelle commande (saisie téléphone / boutique) ---------- */
function orderForm() {
  const m = modal(`<form id="nf"><div class="m-head"><h2>Nouvelle commande</h2><button type="button" class="icon-btn" data-close aria-label="Fermer">${ICON.close}</button></div>
    <div class="m-body">
      <div class="grid2">
        <label class="fl"><span>Nom du client *</span><input id="nName" required maxlength="80"></label>
        <label class="fl"><span>Téléphone *</span><input id="nPhone" type="tel" required maxlength="20"></label>
        <label class="fl"><span>Type</span><select id="nType">${ORDER_TYPES.map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
        <label class="fl"><span>Produit</span><input id="nProd" list="prodList" placeholder="ex. Korean cake fraise"><datalist id="prodList">${state.prods.map(p => `<option value="${esc(p.name)}">`).join("")}</datalist></label>
        <label class="fl"><span>Pour le *</span><input id="nDue" type="date" required value="${addDays(today(), 1)}"></label>
        <label class="fl"><span>Personnes</span><input id="nPers" type="number" min="1"></label>
        <label class="fl"><span>Mode</span><select id="nMode"><option>Retrait en boutique</option><option>Livraison (à confirmer)</option></select></label>
        <label class="fl"><span>Adresse</span><input id="nAddr" maxlength="200"></label>
        <label class="fl"><span>Montant total (DT)</span><input id="nTot" type="number" min="0" step="0.001"></label>
        <label class="fl"><span>Acompte (DT)</span><input id="nDep" type="number" min="0" step="0.001"></label>
      </div>
      <label class="fl"><span>Détails</span><textarea id="nDet" maxlength="1000" placeholder="Parfum, texte, thème…"></textarea></label>
      <label class="fl"><span>Statut</span><select id="nSt">${ORDER_STATUSES.map(s => `<option value="${s.id}"${s.id === "confirmee" ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select></label>
      <p class="err" id="nErr"></p>
    </div>
    <div class="m-foot"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" id="nSave">Créer la commande</button></div></form>`);
  $("#nf", m).onsubmit = async e => {
    e.preventDefault();
    const v = id => $("#" + id, m).value.trim();
    if (v("nName").length < 2 || v("nPhone").replace(/\D/g, "").length < 8 || !v("nDue")) { $("#nErr", m).textContent = "Nom, téléphone (8 chiffres) et date sont obligatoires."; return; }
    const order = {
      type: v("nType"), product: v("nProd"), persons: num(v("nPers")), dueDate: v("nDue"), mode: v("nMode"), address: v("nAddr"),
      name: v("nName"), phone: v("nPhone"), details: v("nDet"), status: v("nSt"), source: "admin",
      total: num(v("nTot")), deposit: num(v("nDep")), internalNote: "", createdAt: fb.serverTimestamp(), createdBy: state.user?.uid || "" };
    $("#nSave", m).disabled = true;
    try {
      const counter = dref("meta", "counter"), ref = fb.doc(col("orders"));
      const n = await fb.runTransaction(fb.db, async tx => {
        const c = await tx.get(counter); const n = (c.exists() ? c.data().n : 0) + 1;
        tx.set(counter, { n }); tx.set(ref, { ...order, number: n, ref: "MR-" + n }); return n;
      });
      closeModal(); toast(`Commande N° ${n} créée ✓`);
    }
    catch (err) { $("#nErr", m).textContent = "Erreur : " + (err.code || err.message); $("#nSave", m).disabled = false; }
  };
}

/* ======================= CALENDRIER ======================= */
let calMonth = new Date(); calMonth.setDate(1);
let calSel = today();
function viewCalendar() {
  actions(`<button class="btn primary" id="aNew">${ICON.plus}Nouvelle commande</button>`);
  $("#aNew").onclick = () => orderForm();
  const y = calMonth.getFullYear(), mth = calMonth.getMonth();
  const first = new Date(y, mth, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const cells = [...Array(42)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const byDay = {};
  state.orders.filter(o => o.status !== "annulee" && o.dueDate).forEach(o => (byDay[o.dueDate] ||= []).push(o));
  const t = today(), sel = (byDay[calSel] || []).sort((a, b) => (a.status > b.status ? 1 : -1));
  $("#vSub").textContent = "Commandes par date de retrait / livraison";
  $("#view").innerHTML = `
    <div class="panel">
      <div class="cal-head"><button class="icon-btn" id="cPrev" aria-label="Mois précédent">‹</button><button class="icon-btn" id="cNext" aria-label="Mois suivant">›</button>
        <h3>${first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</h3><button class="btn sm" id="cToday">Aujourd'hui</button></div>
      <div class="cal">${["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(d => `<div class="dn">${d}</div>`).join("")}
        ${cells.map(d => { const k = ymd(d), L = byDay[k] || [];
          return `<button class="day${d.getMonth() !== mth ? " out" : ""}${k === t ? " today" : ""}${k === calSel ? " sel" : ""}" data-d="${k}">
            <span class="n">${d.getDate()}</span>${L.slice(0, 3).map(o => `<span class="o" style="--c:${ST[o.status]?.color}">${esc(o.name)}</span>`).join("")}
            ${L.length > 3 ? `<span class="more">+${L.length - 3}</span>` : ""}${L.length ? `<span class="cnt">${L.length}</span>` : ""}</button>`; }).join("")}
      </div>
    </div>
    <div class="panel" style="margin-top:1rem"><h3>${esc(fmtLong(calSel))} · ${sel.length} commande${sel.length > 1 ? "s" : ""}</h3>
      ${sel.length ? `<div class="mini-list">${sel.map(miniHtml).join("")}</div>` : '<p class="muted">Aucune commande ce jour-là.</p>'}</div>`;
  $("#cPrev").onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); render(); };
  $("#cNext").onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); render(); };
  $("#cToday").onclick = () => { calMonth = new Date(); calMonth.setDate(1); calSel = today(); render(); };
  $$(".cal .day").forEach(b => b.onclick = () => { calSel = b.dataset.d; render(); });
  bindRows($("#view"));
}

/* ======================= PRODUITS ======================= */
const prodFilter = { q: "", cat: "all" };
const LAYOUTS = { normal: "Normale", wide: "Large (2 colonnes)", tall: "Haute (2 lignes)", big: "Grande (2×2)" };
const UNITS = ["pièce", "part", "kg", "personne", "boîte", "plateau"];
const catName = id => state.cats.find(c => c.id === id)?.name || "Sans catégorie";
function viewProducts() {
  actions(`<button class="btn primary" id="aNew">${ICON.plus}Nouveau produit</button>`);
  $("#aNew").onclick = () => productForm();
  const q = prodFilter.q.toLowerCase();
  const list = state.prods.filter(p => (prodFilter.cat === "all" || (prodFilter.cat === "trompe" ? p.trompe : p.categoryId === prodFilter.cat)) && (!q || (p.name + " " + p.desc).toLowerCase().includes(q)));
  $("#vSub").textContent = `${state.prods.length} produits · ${state.prods.filter(p => p.visible !== false).length} visibles sur le site`;
  $("#view").innerHTML = `
    <div class="toolbar">
      <label class="search">${ICON.search}<input type="search" id="pq" placeholder="Rechercher un produit…" value="${esc(prodFilter.q)}" aria-label="Rechercher"></label>
      <select id="pc" aria-label="Catégorie"><option value="all">Toutes les catégories</option><option value="trompe">Trompe-l'œil (section spéciale)</option>${state.cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select>
    </div>
    ${list.length ? `<div class="pgrid">${list.map(p => `
      <article class="pcard${p.visible === false ? " off" : ""}">
        <div class="ph">${p.image ? `<img src="${esc(imgSrc(p.image))}" alt="" loading="lazy">` : ""}<div class="badges">${p.trompe ? "<span>Trompe-l'œil</span>" : ""}${p.visible === false ? "<span>Masqué</span>" : ""}<span>${esc(LAYOUTS[p.layout] || "Normale")}</span></div></div>
        <div class="bd"><b>${esc(p.name)}</b><small>${esc(catName(p.categoryId))} · ordre ${esc(p.order ?? 0)}</small><small>${esc(p.desc || "")}</small>
          <span class="pr">${num(p.price) != null ? `À partir de ${money(num(p.price))} / ${esc(p.unit || "pièce")}` : "Prix sur demande"}</span></div>
        <div class="ft"><label><span class="switch"><input type="checkbox" data-vis="${esc(p.id)}" ${p.visible !== false ? "checked" : ""} aria-label="Visible sur le site"><i></i></span>Visible</label>
          <button class="icon-btn" data-edit="${esc(p.id)}" aria-label="Modifier">${ICON.edit}</button>
          <button class="icon-btn" data-del="${esc(p.id)}" aria-label="Supprimer">${ICON.trash}</button></div>
      </article>`).join("")}</div>` : empty(state.ready.p ? "Aucun produit" : "Chargement…", state.ready.p ? "Ajoutez un produit ou importez les données de départ dans Paramètres." : "")}`;
  $("#pc").value = prodFilter.cat;
  $("#pc").onchange = e => { prodFilter.cat = e.target.value; render(); };
  const pq = $("#pq"); let tm;
  pq.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { prodFilter.q = pq.value; render(); const n = $("#pq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
  $$("[data-vis]").forEach(i => i.onchange = async () => {
    try { await fb.updateDoc(dref("products", i.dataset.vis), { visible: i.checked, updatedAt: fb.serverTimestamp() }); toast(i.checked ? "Produit visible sur le site" : "Produit masqué"); }
    catch (err) { toast("Erreur : " + (err.code || err.message), "err"); i.checked = !i.checked; }
  });
  $$("[data-edit]").forEach(b => b.onclick = () => productForm(state.prods.find(p => p.id === b.dataset.edit)));
  $$("[data-del]").forEach(b => b.onclick = async () => {
    const p = state.prods.find(x => x.id === b.dataset.del);
    if (!await confirmBox("Supprimer ce produit ?", `« ${p.name} » sera retiré du site et du dashboard.`, "Supprimer")) return;
    try { await fb.deleteDoc(dref("products", p.id)); toast("Produit supprimé"); } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  });
}

async function compressImage(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/webp", .85)) || await new Promise(r => c.toBlob(r, "image/jpeg", .85));
  return { blob, dataUrl: DEMO ? c.toDataURL("image/webp", .7) : null };
}
function uploadCloudinary(blob, onProgress) {
  return new Promise((res, rej) => {
    const fd = new FormData(); fd.append("file", blob, "photo.webp"); fd.append("upload_preset", cloudinary.uploadPreset); fd.append("folder", cloudinary.folder);
    const x = new XMLHttpRequest(); x.open("POST", `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`);
    x.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { try { const r = JSON.parse(x.responseText); if (x.status < 300 && r.secure_url) res(r.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1200/")); else rej(new Error(r.error?.message || "Upload refusé")); } catch (e) { rej(e); } };
    x.onerror = () => rej(new Error("Réseau indisponible")); x.send(fd);
  });
}

function productForm(p = null) {
  const isNew = !p;
  p = p || { name: "", desc: "", categoryId: state.cats[0]?.id || "", price: null, unit: "pièce", layout: "normal", order: (Math.max(0, ...state.prods.map(x => x.order || 0)) + 1), visible: true, trompe: false, question: "", reveal: "", image: "" };
  const m = modal(`<form id="pf"><div class="m-head"><h2>${isNew ? "Nouveau produit" : "Modifier le produit"}</h2><button type="button" class="icon-btn" data-close aria-label="Fermer">${ICON.close}</button></div>
    <div class="m-body">
      <div class="img-pick">
        <div class="pv" id="pPv" title="Glissez une photo ici">${p.image ? `<img src="${esc(imgSrc(p.image))}" alt="">` : "Glissez une photo ici"}</div>
        <div class="upl">
          <label class="btn" style="cursor:pointer">📷 Choisir une photo<input type="file" id="pFile" accept="image/*" hidden></label>
          <div class="bar" hidden id="pBar"><i></i></div>
          <small class="muted" id="pUpMsg">${cloudinaryReady || DEMO ? "La photo est compressée automatiquement (max 1400 px)." : "⚠ Cloudinary non configuré : collez plutôt l'adresse d'une image."}</small>
          <input id="pImg" placeholder="ou adresse de l'image (https://…)" value="${esc(p.image)}">
        </div>
      </div>
      <label class="fl"><span>Nom *</span><input id="pName" required maxlength="80" value="${esc(p.name)}"></label>
      <label class="fl"><span>Description courte</span><input id="pDesc" maxlength="160" value="${esc(p.desc)}"><small>Affichée sous le nom dans la vitrine.</small></label>
      <div class="grid2">
        <label class="fl"><span>Catégorie</span><select id="pCat">${state.cats.map(c => `<option value="${esc(c.id)}"${c.id === p.categoryId ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
        <label class="fl"><span>Taille dans la vitrine</span><select id="pLay">${Object.entries(LAYOUTS).map(([k, v]) => `<option value="${k}"${k === p.layout ? " selected" : ""}>${v}</option>`).join("")}</select></label>
        <label class="fl"><span>Prix à partir de (DT)</span><input id="pPrice" type="number" min="0" step="0.001" value="${esc(p.price ?? "")}" placeholder="Vide = prix sur demande"></label>
        <label class="fl"><span>Unité</span><select id="pUnit">${UNITS.map(u => `<option${u === p.unit ? " selected" : ""}>${u}</option>`).join("")}</select></label>
        <label class="fl"><span>Ordre d'affichage</span><input id="pOrd" type="number" value="${esc(p.order ?? 0)}"><small>Plus petit = affiché en premier.</small></label>
      </div>
      <label class="check"><input type="checkbox" id="pVis" ${p.visible !== false ? "checked" : ""}> Visible sur le site</label>
      <label class="check"><input type="checkbox" id="pTr" ${p.trompe ? "checked" : ""}> Afficher dans « Fruit… ou gâteau ? » (trompe-l'œil, 3 max)</label>
      <div id="pTrF" ${p.trompe ? "" : "hidden"}>
        <div class="grid2">
          <label class="fl"><span>Question (recto)</span><input id="pQ" maxlength="60" value="${esc(p.question)}" placeholder="Une corbeille de fruits ?"></label>
          <label class="fl"><span>Révélation (verso)</span><input id="pR" maxlength="60" value="${esc(p.reveal)}" placeholder="Raté, ce sont des gâteaux."></label>
        </div>
      </div>
      <p class="err" id="pErr"></p>
    </div>
    <div class="m-foot"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" id="pSave">${isNew ? "Ajouter" : "Enregistrer"}</button></div></form>`);
  const v = id => $("#" + id, m).value.trim();
  $("#pTr", m).onchange = e => $("#pTrF", m).hidden = !e.target.checked;
  $("#pImg", m).oninput = e => $("#pPv", m).innerHTML = e.target.value ? `<img src="${esc(imgSrc(e.target.value))}" alt="">` : "Aucune photo";
  let uploading = false;
  const pv = $("#pPv", m);
  pv.addEventListener("dragover", e => { e.preventDefault(); pv.style.borderColor = "var(--gold)"; });
  pv.addEventListener("dragleave", () => pv.style.borderColor = "");
  pv.addEventListener("drop", e => { e.preventDefault(); pv.style.borderColor = ""; const f = e.dataTransfer.files[0]; if (f) handleFile(f); });
  $("#pFile", m).onchange = e => { const f = e.target.files[0]; if (f) handleFile(f); };
  async function handleFile(f) {
    if (!f.type.startsWith("image/")) { $("#pErr", m).textContent = "Ce fichier n'est pas une image."; return; }
    if (!DEMO && !cloudinaryReady) { $("#pErr", m).textContent = "Configurez Cloudinary dans js/firebase-config.js pour envoyer des photos."; return; }
    uploading = true; $("#pSave", m).disabled = true; $("#pBar", m).hidden = false; $("#pUpMsg", m).textContent = "Compression…";
    try {
      const { blob, dataUrl } = await compressImage(f);
      $("#pPv", m).innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="">`;
      let url;
      if (DEMO) { url = dataUrl; $("#pBar i", m).style.width = "100%"; }
      else { $("#pUpMsg", m).textContent = "Envoi…"; url = await uploadCloudinary(blob, r => $("#pBar i", m).style.width = Math.round(r * 100) + "%"); }
      $("#pImg", m).value = url; $("#pUpMsg", m).textContent = "Photo prête ✓ (" + Math.round(blob.size / 1024) + " Ko)";
    } catch (err) { $("#pErr", m).textContent = "Échec de l'envoi : " + err.message; $("#pUpMsg", m).textContent = ""; }
    finally { uploading = false; $("#pSave", m).disabled = false; }
  }
  $("#pf", m).onsubmit = async e => {
    e.preventDefault(); if (uploading) return;
    if (v("pName").length < 2) { $("#pErr", m).textContent = "Le nom est obligatoire."; return; }
    if (!v("pImg")) { $("#pErr", m).textContent = "Ajoutez une photo : la vitrine en a besoin."; return; }
    const data = { name: v("pName"), desc: v("pDesc"), categoryId: v("pCat"), layout: v("pLay"), price: num(v("pPrice")), unit: v("pUnit"),
      order: num(v("pOrd")) ?? 0, visible: $("#pVis", m).checked, trompe: $("#pTr", m).checked, question: v("pQ"), reveal: v("pR"), image: v("pImg"), updatedAt: fb.serverTimestamp() };
    if (data.trompe && state.prods.filter(x => x.trompe && x.visible !== false && x.id !== p.id).length >= 3 && data.visible)
      toast("Seuls les 3 premiers trompe-l'œil (par ordre) sont affichés sur le site.", "gold");
    $("#pSave", m).disabled = true;
    try {
      if (isNew) await fb.addDoc(col("products"), { ...data, createdAt: fb.serverTimestamp() });
      else await fb.updateDoc(dref("products", p.id), data);
      closeModal(); toast(isNew ? "Produit ajouté ✓" : "Produit enregistré ✓");
    } catch (err) { $("#pErr", m).textContent = "Erreur : " + (err.code || err.message); $("#pSave", m).disabled = false; }
  };
}

/* ======================= CATÉGORIES ======================= */
function viewCategories() {
  actions(`<button class="btn primary" id="aNew">${ICON.plus}Nouvelle catégorie</button>`);
  $("#aNew").onclick = () => catForm();
  $("#vSub").textContent = "Les onglets de filtre de la vitrine";
  const n = id => state.prods.filter(p => p.categoryId === id).length;
  $("#view").innerHTML = `<div class="tbl-wrap">${state.cats.length ? `<table class="stack"><thead><tr><th>Nom</th><th>Produits</th><th>Ordre</th><th>Visible</th><th></th></tr></thead><tbody>
    ${state.cats.map(c => `<tr><td><b>${esc(c.name)}</b><small>${esc(c.id)}</small></td><td>${n(c.id)}</td><td class="hide-m">${esc(c.order ?? 0)}</td>
      <td><span class="switch"><input type="checkbox" data-cvis="${esc(c.id)}" ${c.visible !== false ? "checked" : ""} aria-label="Visible"><i></i></span></td>
      <td class="num"><button class="icon-btn" data-cedit="${esc(c.id)}" aria-label="Modifier">${ICON.edit}</button> <button class="icon-btn" data-cdel="${esc(c.id)}" aria-label="Supprimer">${ICON.trash}</button></td></tr>`).join("")}
    </tbody></table>` : empty(state.ready.c ? "Aucune catégorie" : "Chargement…", state.ready.c ? "Créez vos catégories ou importez les données de départ." : "")}</div>`;
  $$("[data-cvis]").forEach(i => i.onchange = async () => { try { await fb.updateDoc(dref("categories", i.dataset.cvis), { visible: i.checked }); toast("Catégorie mise à jour"); } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); } });
  $$("[data-cedit]").forEach(b => b.onclick = () => catForm(state.cats.find(c => c.id === b.dataset.cedit)));
  $$("[data-cdel]").forEach(b => b.onclick = async () => {
    const c = state.cats.find(x => x.id === b.dataset.cdel);
    if (n(c.id)) { toast(`Impossible : ${n(c.id)} produit(s) utilisent « ${c.name} ». Déplacez-les d'abord.`, "err"); return; }
    if (!await confirmBox("Supprimer la catégorie ?", `« ${c.name} » sera supprimée.`, "Supprimer")) return;
    try { await fb.deleteDoc(dref("categories", c.id)); toast("Catégorie supprimée"); } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  });
}
function catForm(c = null) {
  const isNew = !c; c = c || { name: "", order: state.cats.length + 1, visible: true };
  const m = modal(`<form id="cf"><div class="m-head"><h2>${isNew ? "Nouvelle catégorie" : "Modifier la catégorie"}</h2><button type="button" class="icon-btn" data-close aria-label="Fermer">${ICON.close}</button></div>
    <div class="m-body"><label class="fl"><span>Nom *</span><input id="cName" required maxlength="40" value="${esc(c.name)}"></label>
      <label class="fl"><span>Ordre</span><input id="cOrd" type="number" value="${esc(c.order ?? 0)}"></label>
      <label class="check"><input type="checkbox" id="cVis" ${c.visible !== false ? "checked" : ""}> Visible sur le site</label><p class="err" id="cErr"></p></div>
    <div class="m-foot"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary">${isNew ? "Créer" : "Enregistrer"}</button></div></form>`, { size: "sm" });
  $("#cf", m).onsubmit = async e => {
    e.preventDefault();
    const name = $("#cName", m).value.trim(); if (name.length < 2) { $("#cErr", m).textContent = "Nom obligatoire."; return; }
    const data = { name, order: num($("#cOrd", m).value) ?? 0, visible: $("#cVis", m).checked };
    try {
      if (isNew) { let id = slug(name) || "cat"; while (state.cats.some(x => x.id === id)) id += "-2"; await fb.setDoc(dref("categories", id), data); }
      else await fb.updateDoc(dref("categories", c.id), data);
      closeModal(); toast("Catégorie enregistrée ✓");
    } catch (err) { $("#cErr", m).textContent = "Erreur : " + (err.code || err.message); }
  };
}

/* ======================= CLIENTS ======================= */
let clientQ = "";
function clientsList() {
  const map = new Map();
  state.orders.forEach(o => {
    const k = phoneDigits(o.phone) || o.name; if (!k) return;
    const c = map.get(k) || { name: o.name, phone: o.phone, n: 0, total: 0, last: null, first: null };
    c.n++; if (o.status !== "annulee") c.total += num(o.total) || 0;
    const d = tsDate(o.createdAt); if (d && (!c.last || d > c.last)) { c.last = d; c.name = o.name; }
    if (d && (!c.first || d < c.first)) c.first = d;
    map.set(k, c);
  });
  return [...map.values()].sort((a, b) => b.n - a.n || b.total - a.total);
}
function viewClients() {
  actions(`<button class="btn" id="aCsv">${ICON.dl}Exporter</button>`);
  const all = clientsList(), q = clientQ.toLowerCase();
  const list = all.filter(c => !q || (c.name + " " + c.phone).toLowerCase().includes(q));
  $("#aCsv").onclick = () => download(`clients-mrabet-${today()}.csv`, csv([["Nom", "Téléphone", "Commandes", "Total (DT)", "Première commande", "Dernière commande"], ...all.map(c => [c.name, c.phone, c.n, c.total, fmtDT(c.first), fmtDT(c.last)])]));
  $("#vSub").textContent = `${all.length} clients · ${all.filter(c => c.n > 1).length} fidèles (2 commandes ou plus)`;
  $("#view").innerHTML = `<div class="toolbar"><label class="search">${ICON.search}<input type="search" id="cq" placeholder="Rechercher un client…" value="${esc(clientQ)}" aria-label="Rechercher"></label></div>
    <div class="tbl-wrap">${list.length ? `<table class="stack"><thead><tr><th>Client</th><th>Commandes</th><th style="text-align:right">Total</th><th>Dernière</th><th></th></tr></thead><tbody>
      ${list.map(c => `<tr><td><b>${esc(c.name)}</b><small>${esc(c.phone)}</small></td><td>${c.n}${c.n > 1 ? ' <span class="tag">Fidèle</span>' : ""}</td><td class="num">${money(c.total)}</td>
        <td class="hide-m nowrap">${fmtDT(c.last)}</td><td class="num"><a class="icon-btn" href="https://wa.me/${phoneDigits(c.phone)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a> <a class="icon-btn" href="tel:+${phoneDigits(c.phone)}" aria-label="Appeler">${ICON.phone}</a></td></tr>`).join("")}
    </tbody></table>` : empty("Aucun client", "Les clients apparaissent automatiquement à partir des commandes.")}</div>`;
  const cq = $("#cq"); let tm;
  cq.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { clientQ = cq.value; render(); const n = $("#cq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
}

/* ======================= PARAMÈTRES ======================= */
function viewSettings() {
  const s = state.settings;
  $("#vSub").textContent = "Informations du site et réglages des commandes";
  actions(`<button class="btn primary" id="sSave">Enregistrer</button>`);
  $("#view").innerHTML = `<form id="sf" class="set-grid">
    <div class="panel"><h3>Boutique</h3><p class="muted">Affiché sur le site (adresse, téléphones, footer).</p>
      <label class="fl"><span>Nom</span><input name="shopName" value="${esc(s.shopName)}"></label>
      <div class="grid2"><label class="fl"><span>Téléphone 1</span><input name="phone1" value="${esc(s.phone1)}"></label><label class="fl"><span>Téléphone 2</span><input name="phone2" value="${esc(s.phone2)}"></label></div>
      <label class="fl"><span>Numéro WhatsApp des commandes</span><input name="whatsapp" value="${esc(s.whatsapp)}"><small>Format international sans + : 216XXXXXXXX</small></label>
      <label class="fl"><span>Adresse</span><input name="address" value="${esc(s.address)}"></label>
      <label class="fl"><span>Horaires</span><input name="hours" maxlength="120" value="${esc(s.hours || "")}" placeholder="ex. Tous les jours, 6h – 23h"><small>Laissez vide pour ne pas les afficher.</small></label>
      <div class="grid2"><label class="fl"><span>Instagram (sans @)</span><input name="instagram" value="${esc(s.instagram)}"></label>
      <label class="fl"><span>Recherche Google Maps</span><input name="mapsQuery" value="${esc(s.mapsQuery)}"></label></div>
    </div>
    <div class="panel"><h3>Commandes en ligne</h3><p class="muted">Ouvrez ou fermez les commandes du site en un clic.</p>
      <div class="row-sw"><div><b>Commandes ouvertes</b><small>Fermé : le formulaire est remplacé par votre message.</small></div><span class="switch"><input type="checkbox" name="ordersOpen" ${s.ordersOpen !== false ? "checked" : ""}><i></i></span></div>
      <label class="fl"><span>Message quand c'est fermé</span><textarea name="closedMessage">${esc(s.closedMessage)}</textarea></label>
      <div class="row-sw"><div><b>Livraison proposée</b><small>Ajoute le choix « Livraison » au formulaire.</small></div><span class="switch"><input type="checkbox" name="deliveryEnabled" ${s.deliveryEnabled !== false ? "checked" : ""}><i></i></span></div>
      <label class="fl"><span>Délai minimum (jours)</span><input type="number" min="0" max="30" name="minDelayDays" value="${esc(s.minDelayDays ?? 1)}"><small>Ex. 1 = le client ne peut pas commander pour aujourd'hui.</small></label>
    </div>
    <div class="panel"><h3>Bandeau d'annonce</h3><p class="muted">Un message en haut du site : promo, fête, fermeture…</p>
      <div class="row-sw"><div><b>Afficher le bandeau</b></div><span class="switch"><input type="checkbox" name="annActive" ${s.announcement?.active ? "checked" : ""}><i></i></span></div>
      <label class="fl"><span>Texte</span><input name="annText" maxlength="140" value="${esc(s.announcement?.text || "")}"></label>
    </div>
    <div class="panel"><h3>Outils</h3>
      <div class="row-sw"><div><b>Notifications de nouvelles commandes</b><small>Son + alerte du navigateur quand le dashboard est ouvert.</small></div><button type="button" class="btn sm" id="sNotif">Activer</button></div>
      <div class="row-sw"><div><b>Exporter toutes les commandes</b><small>Fichier CSV lisible dans Excel.</small></div><button type="button" class="btn sm" id="sCsv">${ICON.dl}CSV</button></div>
      <div class="row-sw"><div><b>Importer les données de départ</b><small>Catégories et ${DEFAULT_PRODUCTS.length} produits du site (les produits existants avec le même identifiant sont remplacés).</small></div><button type="button" class="btn sm gold" id="sSeed">Importer</button></div>
      <div class="row-sw"><div><b>Mot de passe</b><small>Recevoir un e-mail pour le changer.</small></div><button type="button" class="btn sm" id="sPw">Changer</button></div>
      ${DEMO ? '<div class="row-sw"><div><b>Réinitialiser la démo</b><small>Efface les données de démonstration de ce navigateur.</small></div><button type="button" class="btn sm danger" id="sReset">Réinitialiser</button></div>' : ""}
    </div></form>`;
  const f = $("#sf");
  f.oninput = () => { dirtySettings = true; };
  $("#sSave").onclick = async () => {
    const g = n => f.elements[n];
    const wa = g("whatsapp").value.replace(/\D/g, "");
    if (wa.length < 11) { toast("Numéro WhatsApp invalide (ex. 21626089707)", "err"); return; }
    const data = { shopName: g("shopName").value.trim(), phone1: g("phone1").value.trim(), phone2: g("phone2").value.trim(), whatsapp: wa,
      address: g("address").value.trim(), hours: g("hours").value.trim(), instagram: g("instagram").value.trim().replace(/^@/, ""), mapsQuery: g("mapsQuery").value.trim(),
      ordersOpen: g("ordersOpen").checked, closedMessage: g("closedMessage").value.trim(), deliveryEnabled: g("deliveryEnabled").checked,
      minDelayDays: Math.max(0, Math.min(30, num(g("minDelayDays").value) ?? 0)),
      announcement: { active: g("annActive").checked, text: g("annText").value.trim() }, updatedAt: fb.serverTimestamp() };
    try { await fb.setDoc(dref("settings", "site"), data, { merge: true }); dirtySettings = false; toast("Paramètres enregistrés ✓"); }
    catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  };
  $("#sNotif").onclick = async () => {
    if (!("Notification" in window)) { toast("Ce navigateur ne gère pas les notifications.", "err"); return; }
    const r = await Notification.requestPermission(); toast(r === "granted" ? "Notifications activées ✓" : "Notifications refusées par le navigateur.", r === "granted" ? "" : "err"); beep();
  };
  $("#sCsv").onclick = () => exportOrders(state.orders);
  $("#sPw").onclick = async () => { try { await fb.sendPasswordResetEmail(fb.auth, fb.auth.currentUser.email); toast("E-mail envoyé à " + fb.auth.currentUser.email); } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); } };
  $("#sSeed").onclick = async () => {
    if (!await confirmBox("Importer les données de départ ?", `${DEFAULT_CATEGORIES.length} catégories et ${DEFAULT_PRODUCTS.length} produits vont être ajoutés. Les paramètres ne sont créés que s'ils n'existent pas.`, "Importer", false)) return;
    try {
      const b = fb.writeBatch(fb.db);
      DEFAULT_CATEGORIES.forEach(({ id, ...c }) => b.set(dref("categories", id), c));
      DEFAULT_PRODUCTS.forEach(({ id, ...p }) => b.set(dref("products", id), { ...p, createdAt: fb.serverTimestamp(), updatedAt: fb.serverTimestamp() }));
      const cur = await fb.getDoc(dref("settings", "site"));
      if (!cur.exists()) b.set(dref("settings", "site"), { ...DEFAULT_SETTINGS, updatedAt: fb.serverTimestamp() });
      await b.commit(); toast("Données importées ✓");
    } catch (err) { toast("Erreur : " + (err.code || err.message), "err"); }
  };
  $("#sReset")?.addEventListener("click", async () => {
    if (!await confirmBox("Réinitialiser la démo ?", "Les données de démonstration de ce navigateur seront effacées.", "Réinitialiser")) return;
    fb.resetDemo(); location.reload();
  });
}
