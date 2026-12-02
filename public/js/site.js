// Site public Pâtisserie Mrabet : animations + contenu Firestore + commandes.
import { isConfigured } from "./firebase-config.js";
import { DEFAULT_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, ORDER_TYPES } from "./demo-data.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>';

let fb = null;               // module Firebase (chargé seulement si configuré)
let S = { ...DEFAULT_SETTINGS };
let CATS = DEFAULT_CATEGORIES, PRODS = DEFAULT_PRODUCTS;

$("#yr").textContent = new Date().getFullYear();

/* ---------------- loader ---------------- */
let started = false;
function done() {
  if (started) return; started = true;
  $("#loader").classList.add("done"); document.body.classList.add("ready"); countUp();
}
addEventListener("load", () => setTimeout(done, reduce ? 0 : 700));
setTimeout(done, 3000);

/* ---------------- header / burger ---------------- */
const header = $("#top"), links = $("#links"), burger = $("#burger");
burger.addEventListener("click", () => { const o = links.classList.toggle("open"); burger.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); });
$$("a", links).forEach(a => a.addEventListener("click", () => { links.classList.remove("open"); burger.classList.remove("open"); }));

/* ---------------- scroll: parallax + moulin ---------------- */
const blades = $$(".brand .blades, #millBig .blades");
let angle = 0, lastY = scrollY, vel = 0;
(function frame() {
  const y = scrollY;
  header.classList.toggle("scrolled", y > 30);
  vel = vel * .9 + Math.abs(y - lastY) * .08; lastY = y;
  if (!reduce) {
    angle += .35 + vel;
    blades.forEach(b => b.style.transform = `rotate(${angle}deg)`);
    $$("[data-speed]").forEach(el => {
      const r = el.getBoundingClientRect(), c = r.top + r.height / 2 - innerHeight / 2;
      el.style.translate = `0 ${Math.max(-70, Math.min(70, c * el.dataset.speed))}px`;
    });
  }
  requestAnimationFrame(frame);
})();

/* ---------------- reveal ---------------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
function observe(root = document) { $$(".rv:not(.in)", root).forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); }); }
observe();

function countUp() {
  $$("[data-count]").forEach(el => {
    const t = parseFloat(el.dataset.count), dec = t % 1 ? 1 : 0, t0 = performance.now();
    (function step(n) { const p = Math.min((n - t0) / 1600, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (t * e).toFixed(dec); if (p < 1) requestAnimationFrame(step); })(t0);
  });
}

/* ---------------- journée : photo sticky ---------------- */
const moments = $$(".moment"), photos = $$("#dayPhoto img");
const mo = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const i = +e.target.dataset.i;
  moments.forEach(m => m.classList.toggle("on", m === e.target));
  photos.forEach((p, k) => p.classList.toggle("on", k === i));
}), { rootMargin: "-45% 0px -45% 0px" });
moments.forEach(m => mo.observe(m));

/* ---------------- rendu dynamique ---------------- */
const fmtPrice = p => p.price != null && p.price !== "" ? `<span class="price">À partir de ${esc(Number(p.price).toFixed(3).replace(/\.?0+$/, ""))} DT${p.unit ? " / " + esc(p.unit) : ""}</span>` : "";
const layoutClass = { big: "w2 h2", wide: "w2", tall: "h2", normal: "" };

function renderTrompe() {
  const list = PRODS.filter(p => p.visible !== false && p.trompe).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).slice(0, 3);
  const grid = $("#trompeGrid");
  $("#trompe").hidden = !list.length;
  grid.innerHTML = list.map(p => `
    <div class="flip rv" tabindex="0" role="button" aria-label="Retourner la carte : ${esc(p.name)}">
      <div class="flip-in">
        <div class="face front"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><div class="q"><b>${esc(p.question || p.name)}</b><small>Touchez pour voir ↻</small></div></div>
        <div class="face back"><span class="big">${esc(p.reveal || "C'est un gâteau !")}</span><p>${esc(p.desc)}</p><span class="tag">Trompe-l'œil${p.price != null && p.price !== "" ? " · " + esc(p.price) + " DT" : ""}</span></div>
      </div>
    </div>`).join("");
  $$(".flip", grid).forEach(f => {
    const t = () => f.classList.toggle("on");
    f.addEventListener("click", t);
    f.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } });
  });
  observe(grid);
}

let filter = "all";
function renderVitrine() {
  const cats = CATS.filter(c => c.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const prods = PRODS.filter(p => p.visible !== false && !p.trompe).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const used = cats.filter(c => prods.some(p => p.categoryId === c.id));
  $("#tabs").innerHTML = `<button class="tab${filter === "all" ? " on" : ""}" data-f="all">Tout</button>` +
    used.map(c => `<button class="tab${filter === c.id ? " on" : ""}" data-f="${esc(c.id)}">${esc(c.name)}</button>`).join("");
  $("#bento").innerHTML = prods.length ? prods.map(p => `
    <article class="card ${layoutClass[p.layout] || ""} rv" data-c="${esc(p.categoryId)}">
      <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">
      <div class="info"><div><b>${esc(p.name)}</b><small>${esc(p.desc)}</small>${fmtPrice(p)}</div>
      <a href="#commande" data-product="${esc(p.name)}" aria-label="Commander ${esc(p.name)}">${PLUS}</a></div>
    </article>`).join("") : '<p class="empty-v">La vitrine se remplit bientôt…</p>';
  $$("#tabs .tab").forEach(tab => tab.addEventListener("click", () => { filter = tab.dataset.f; applyFilter(); }));
  applyFilter();
  observe($("#bento"));
}
function applyFilter() {
  $$("#tabs .tab").forEach(t => t.classList.toggle("on", t.dataset.f === filter));
  $$("#bento .card").forEach(c => { const show = filter === "all" || c.dataset.c === filter; c.classList.toggle("hide", !show); if (show) c.classList.add("in"); });
}

function renderSettings() {
  const telHref = n => "tel:+216" + String(n || "").replace(/\D/g, "").replace(/^216/, "");
  $$("[data-bind]").forEach(el => { const v = S[el.dataset.bind]; if (v) el.textContent = v; });
  $$("[data-tel]").forEach(el => {
    const v = S[el.dataset.tel];
    if (!v) { el.hidden = true; return; }
    el.hidden = false; el.href = telHref(v);
    const b = el.querySelector("b"); (b || el).textContent = v;
  });
  $$("[data-show]").forEach(el => el.hidden = !S[el.dataset.show]);
  const wa = "https://wa.me/" + String(S.whatsapp || "").replace(/\D/g, "");
  $(".fab").href = wa;
  if (S.instagram) $$('a[href*="instagram.com"]').forEach(a => a.href = "https://www.instagram.com/" + encodeURIComponent(S.instagram) + "/");
  if (S.mapsQuery) {
    const q = encodeURIComponent(S.mapsQuery);
    const fr = $(".map iframe"); if (fr) fr.src = `https://maps.google.com/maps?q=${q}&z=16&output=embed`;
    $$('a[href*="google.com/maps"]').forEach(a => a.href = "https://www.google.com/maps/search/?api=1&query=" + q);
  }
  // annonce
  const ann = S.announcement || {};
  let closed = false; try { closed = sessionStorage.getItem("annClosed") === ann.text; } catch {}
  const showAnn = ann.active && ann.text && !closed;
  $("#announce").hidden = !showAnn; document.body.classList.toggle("has-announce", !!showAnn);
  $("#announceText").textContent = ann.text || "";
  // commandes ouvertes / livraison / délai
  $("#closedBox").hidden = S.ordersOpen !== false;
  $("#orderForm").hidden = S.ordersOpen === false;
  $("#closedMsg").textContent = S.closedMessage || "";
  const mode = $("#mode");
  mode.innerHTML = '<option>Retrait en boutique</option>' + (S.deliveryEnabled !== false ? '<option>Livraison (à confirmer)</option>' : "");
  const d = new Date(); d.setDate(d.getDate() + (Number(S.minDelayDays) || 0));
  $("#date").min = d.toISOString().slice(0, 10);
  toggleAddr();
}
$("#announceClose").addEventListener("click", () => {
  $("#announce").hidden = true; document.body.classList.remove("has-announce");
  try { sessionStorage.setItem("annClosed", (S.announcement || {}).text || ""); } catch {}
});

function renderChips() {
  $("#prodChips").innerHTML = ORDER_TYPES.map((t, i) =>
    `<input type="radio" name="p" id="p${i}" value="${esc(t)}"${i === 0 ? " checked" : ""}><label for="p${i}">${esc(t)}</label>`).join("");
}

function renderAll() { renderSettings(); renderTrompe(); renderVitrine(); }

/* ---------------- commande ---------------- */
const form = $("#orderForm"), bars = $$(".steps i", form), msgEl = $("#formMsg");
let chosenProduct = "";
const val = id => $("#" + id).value.trim();
function toggleAddr() { $("#addrField").hidden = !$("#mode").value.startsWith("Livraison"); }
$("#mode").addEventListener("change", toggleAddr);

function progress() {
  const filled = [val("parts") || val("date"), val("name") && val("phone")].filter(Boolean).length;
  bars.forEach((b, i) => b.classList.toggle("on", i <= filled));
}
form.addEventListener("input", e => { e.target.classList?.remove("bad"); progress(); });

const typeFor = name => {
  const n = name.toLowerCase();
  if (n.includes("korean")) return "Korean cake";
  if (n.includes("pièce montée")) return "Pièce montée";
  if (n.includes("anniversaire")) return "Gâteau d'anniversaire";
  if (n.includes("trompe")) return "Trompe-l'œil";
  if (n.includes("verrine")) return "Verrines / buffet";
  if (n.includes("plateau") || n.includes("kounefa") || n.includes("millefeuille")) return "Plateau gâteaux tunisiens";
  return "Autre";
};
document.addEventListener("click", e => {
  const a = e.target.closest("[data-product]"); if (!a) return;
  chosenProduct = a.dataset.product;
  const t = typeFor(chosenProduct);
  const input = $$('#prodChips input').find(i => i.value === t); if (input) input.checked = true;
  msgEl.className = "form-msg"; msgEl.textContent = "Produit choisi : " + chosenProduct;
  progress();
});

function makeRef() {
  const d = new Date(), pad = n => String(n).padStart(2, "0");
  return `MR-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
function openLink(url) {
  const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  const name = val("name"), phone = val("phone");
  let bad = false;
  if (name.length < 2) { $("#name").classList.add("bad"); bad = true; }
  if (phone.replace(/\D/g, "").length < 8) { $("#phone").classList.add("bad"); bad = true; }
  if (bad) { msgEl.className = "form-msg err"; msgEl.textContent = "Merci d'indiquer votre nom et un numéro de téléphone valide."; return; }

  const order = {
    ref: "", number: null,
    type: $('#prodChips input:checked')?.value || "Autre",
    product: chosenProduct,
    persons: val("parts") ? Math.max(1, Math.min(1000, parseInt(val("parts"), 10) || 1)) : null,
    dueDate: val("date"),
    mode: val("mode"),
    address: $("#addrField").hidden ? "" : val("address"),
    name, phone, details: val("msg"),
    status: "nouvelle", source: "site", total: null, deposit: null, internalNote: ""
  };

  const btn = $("button[type=submit]", form); btn.disabled = true;
  msgEl.className = "form-msg"; msgEl.textContent = "Envoi de la commande…";
  if (fb) {
    try {
      // Numéro de commande : compteur meta/counter incrémenté en transaction
      const counter = fb.doc(fb.db, "meta", "counter"), ref = fb.doc(fb.collection(fb.db, "orders"));
      order.number = await fb.runTransaction(fb.db, async tx => {
        const c = await tx.get(counter);
        const n = (c.exists() ? c.data().n : 0) + 1;
        tx.set(counter, { n });
        tx.set(ref, { ...order, number: n, ref: "MR-" + n, createdAt: fb.serverTimestamp() });
        return n;
      });
      order.ref = "MR-" + order.number;
    } catch (err) {
      console.error(err);
      msgEl.className = "form-msg err"; msgEl.textContent = "Commande non enregistrée, mais vous pouvez l'envoyer par WhatsApp.";
    }
  }
  if (!order.ref) order.ref = makeRef();
  const d = order.dueDate ? new Date(order.dueDate + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";
  const text = [
    `Bonjour ${S.shopName || "Pâtisserie Mrabet"} 👋, je souhaite passer une commande (réf. ${order.ref}) :`,
    "• Type : " + order.type,
    order.product && "• Produit : " + order.product,
    order.persons && "• Personnes : " + order.persons,
    d && "• Pour le : " + d,
    "• " + order.mode + (order.address ? " — " + order.address : ""),
    order.details && "• Détails : " + order.details,
    `— ${name} (${phone})`
  ].filter(Boolean).join("\n");
  const url = "https://wa.me/" + String(S.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
  if (!msgEl.classList.contains("err")) { msgEl.className = "form-msg ok"; msgEl.innerHTML = `Merci ${esc(name)} ! Commande <b>${order.number ? "N° " + order.number : esc(order.ref)}</b> reçue. <a href="${esc(url)}" target="_blank" rel="noopener" style="text-decoration:underline">Confirmer sur WhatsApp</a>`; }
  openLink(url);
  btn.disabled = false;
  form.reset(); chosenProduct = ""; renderChips(); toggleAddr(); progress();
});

/* ---------------- chargement des données ---------------- */
renderChips();
renderAll();

if (isConfigured) {
  try {
    fb = await import("./fb.js");
    const [sSnap, cSnap, pSnap] = await Promise.all([
      fb.getDoc(fb.doc(fb.db, "settings", "site")),
      fb.getDocs(fb.collection(fb.db, "categories")),
      fb.getDocs(fb.query(fb.collection(fb.db, "products"), fb.where("visible", "==", true), fb.orderBy("order")))
    ]);
    if (sSnap.exists()) S = { ...DEFAULT_SETTINGS, ...sSnap.data() };
    if (!cSnap.empty) CATS = cSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (!pSnap.empty) PRODS = pSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  } catch (err) {
    console.warn("Firebase indisponible, mode démo :", err);
  }
}
