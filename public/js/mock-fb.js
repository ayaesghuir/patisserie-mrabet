// Firebase simulé en mémoire (+ localStorage) : même API que js/fb.js.
// Sert au "mode démo" du dashboard tant que Firebase n'est pas configuré.
// Rien n'est envoyé sur Internet.
const KEY = "mrabet-demo-db-v1";

export class Timestamp {
  constructor(ms) { this._ms = ms; }
  toDate() { return new Date(this._ms); }
  toMillis() { return this._ms; }
  static now() { return new Timestamp(Date.now()); }
  static fromDate(d) { return new Timestamp(d.getTime()); }
}
const SERVER_TS = { __serverTs: true };
export const serverTimestamp = () => SERVER_TS;

const enc = v => v instanceof Timestamp ? { __ts: v._ms } : Array.isArray(v) ? v.map(enc) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) : v;
const dec = v => v && typeof v === "object" && "__ts" in v ? new Timestamp(v.__ts) : Array.isArray(v) ? v.map(dec) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)])) : v;
const resolve = v => v === SERVER_TS ? Timestamp.now() : Array.isArray(v) ? v.map(resolve) : v && typeof v === "object" && !(v instanceof Timestamp) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x)])) : v;
const clone = v => dec(JSON.parse(JSON.stringify(enc(v))));

let store = {};
try { store = dec(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { store = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(enc(store))); } catch {} };
const colData = n => (store[n] ||= {});

export const db = { mock: true };
export const app = { mock: true };
export const auth = { currentUser: null };

export const collection = (_db, name) => ({ kind: "col", name });
export const doc = (a, b, c) => {
  if (a && a.kind === "col") return { kind: "doc", col: a.name, id: b || Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4) };
  return { kind: "doc", col: b, id: c };
};
export const orderBy = (field, dir = "asc") => ({ t: "orderBy", field, dir });
export const where = (field, op, value) => ({ t: "where", field, op, value });
export const limit = n => ({ t: "limit", n });
export const query = (col, ...cons) => ({ kind: "query", name: col.name, cons });

const get = (o, path) => path.split(".").reduce((x, k) => x?.[k], o);
const cmpVal = v => v instanceof Timestamp ? v._ms : v;
function snapDoc(col, id) {
  const d = colData(col)[id];
  return { id, ref: { kind: "doc", col, id }, exists: () => !!d, data: () => d ? clone(d) : undefined };
}
function runQuery(q) {
  const name = q.kind === "col" ? q.name : q.name;
  let ids = Object.keys(colData(name));
  const cons = q.cons || [];
  for (const c of cons.filter(c => c.t === "where")) {
    ids = ids.filter(id => {
      const v = cmpVal(get(colData(name)[id], c.field)), w = cmpVal(c.value);
      switch (c.op) {
        case "==": return v === w; case "!=": return v !== w; case ">": return v > w; case ">=": return v >= w;
        case "<": return v < w; case "<=": return v <= w; case "in": return (c.value || []).includes(v);
        default: return false;
      }
    });
  }
  for (const c of cons.filter(c => c.t === "orderBy").reverse()) {
    ids.sort((a, b) => {
      const x = cmpVal(get(colData(name)[a], c.field)), y = cmpVal(get(colData(name)[b], c.field));
      const r = x === y ? 0 : x == null ? -1 : y == null ? 1 : x > y ? 1 : -1;
      return c.dir === "desc" ? -r : r;
    });
  }
  const lim = cons.find(c => c.t === "limit"); if (lim) ids = ids.slice(0, lim.n);
  const docs = ids.map(id => snapDoc(name, id));
  return { empty: !docs.length, size: docs.length, docs, forEach: f => docs.forEach(f) };
}

const listeners = new Set();
// Synchronisation entre onglets (comme le temps réel Firebase)
addEventListener("storage", e => {
  if (e.key !== KEY) return;
  try { store = dec(JSON.parse(e.newValue || "{}")); } catch { return; }
  listeners.forEach(l => l.fire());
});
function emit() { save(); queueMicrotask(() => listeners.forEach(l => l.fire())); }
const delay = () => new Promise(r => setTimeout(r, 60));

export async function getDoc(ref) { await delay(); return snapDoc(ref.col, ref.id); }
export async function getDocs(q) { await delay(); return runQuery(q); }
export async function setDoc(ref, data, opts = {}) {
  await delay();
  const cur = colData(ref.col)[ref.id];
  const val = resolve(data);
  colData(ref.col)[ref.id] = opts.merge && cur ? deepMerge(cur, val) : val;
  emit();
}
export async function addDoc(col, data) { const ref = doc(col); await setDoc(ref, data); return ref; }
export async function updateDoc(ref, data) {
  await delay();
  const cur = colData(ref.col)[ref.id];
  if (!cur) throw new Error("Document introuvable");
  for (const [k, v] of Object.entries(resolve(data))) {
    const parts = k.split("."); let o = cur;
    parts.slice(0, -1).forEach(p => { o = (o[p] && typeof o[p] === "object") ? o[p] : (o[p] = {}); });
    o[parts.at(-1)] = v;
  }
  emit();
}
export async function deleteDoc(ref) { await delay(); delete colData(ref.col)[ref.id]; emit(); }
function deepMerge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Timestamp) && a[k] && typeof a[k] === "object" ? deepMerge(a[k], v) : v;
  return out;
}
export async function runTransaction(_db, fn) {
  const writes = [];
  const tx = {
    get: ref => getDoc(ref),
    set(ref, data, opts) { writes.push(() => setDoc(ref, data, opts)); return tx; },
    update(ref, data) { writes.push(() => updateDoc(ref, data)); return tx; },
    delete(ref) { writes.push(() => deleteDoc(ref)); return tx; }
  };
  const out = await fn(tx);
  for (const w of writes) await w();
  return out;
}
export function writeBatch() {
  const ops = [];
  return {
    set(ref, data, opts) { ops.push(() => setDoc(ref, data, opts)); return this; },
    update(ref, data) { ops.push(() => updateDoc(ref, data)); return this; },
    delete(ref) { ops.push(() => deleteDoc(ref)); return this; },
    async commit() { for (const op of ops) await op(); }
  };
}
export function onSnapshot(target, cb, onErr) {
  const l = { fire: () => { try { cb(target.kind === "doc" ? snapDoc(target.col, target.id) : runQuery(target)); } catch (e) { onErr?.(e); } } };
  listeners.add(l); setTimeout(l.fire, 30);
  return () => listeners.delete(l);
}

/* ---------- auth ---------- */
const authCbs = new Set();
const DEMO_USER = { uid: "demo-admin", email: "admin@demo.tn", displayName: "Admin démo" };
let signedIn = false; try { signedIn = localStorage.getItem(KEY + "-auth") === "1"; } catch {}
auth.currentUser = signedIn ? DEMO_USER : null;
export function onAuthStateChanged(_a, cb) { authCbs.add(cb); setTimeout(() => cb(auth.currentUser), 20); return () => authCbs.delete(cb); }
const setUser = u => { auth.currentUser = u; try { localStorage.setItem(KEY + "-auth", u ? "1" : "0"); } catch {} authCbs.forEach(cb => cb(u)); };
export async function signInWithEmailAndPassword(_a, email, pass) {
  await delay();
  if (!email || !pass || pass.length < 4) { const e = new Error("bad"); e.code = "auth/invalid-credential"; throw e; }
  setUser({ ...DEMO_USER, email }); return { user: auth.currentUser };
}
export async function signOut() { setUser(null); }
export async function sendPasswordResetEmail() { await delay(); }

/* ---------- jeu de données de démonstration ---------- */
export function seedIfEmpty({ settings, categories, products }) {
  if (store.__seeded) return;
  store.admins = { "demo-admin": { name: "Admin démo" } };
  store.settings = { site: { ...settings } };
  store.categories = Object.fromEntries(categories.map(({ id, ...c }) => [id, c]));
  store.products = Object.fromEntries(products.map(({ id, ...p }) => [id, { ...p, createdAt: Timestamp.now() }]));
  // ~45 commandes fictives sur 60 jours pour la démonstration
  const names = ["Sarra B.", "Mehdi K.", "Ines T.", "Yassine M.", "Amira H.", "Karim S.", "Rim J.", "Oussema D.", "Nour F.", "Hela G.", "Walid C.", "Asma R.", "Fatma Z.", "Anis L.", "Mariem A.", "Skander N.", "Leila O.", "Hamza E.", "Ons M.", "Bilel T."];
  const types = ["Gâteau d'anniversaire", "Gâteau d'anniversaire", "Pièce montée", "Trompe-l'œil", "Korean cake", "Plateau gâteaux tunisiens", "Verrines / buffet", "Autre"];
  const prods = ["Korean cake fraise", "", "Entremets miroir", "", "Korean cake caramel", "Kounefa pistache", "", "Millefeuilles"];
  const det = ["Chocolat-noisette, écrire « Joyeux anniversaire Lina »", "Thème licorne, 3 bougies", "", "Sans fruits secs svp", "Fraise et crème légère", "", "Écrire « Félicitations Dr Ahmed »", ""];
  const prices = [45, 65, 380, 72, 55, 120, 210, 90, 150, 38];
  const day = 864e5, now = Date.now(), ymd = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  store.orders = {};
  const N = 45;
  for (let i = 0; i < N; i++) {
    const age = Math.floor((N - 1 - i) * 60 / N + rnd() * 1.3);         // de 60 jours à aujourd'hui
    const created = now - age * day - Math.floor(rnd() * 10) * 3600e3;
    const due = i >= N - 10 ? now + (1 + Math.floor(rnd() * 9)) * day : created + (1 + Math.floor(rnd() * 6)) * day;
    const t = Math.floor(rnd() * types.length);
    let st = due < now - day ? (rnd() < .1 ? "annulee" : "livree") : ["nouvelle", "confirmee", "preparation", "prete", "nouvelle"][Math.floor(rnd() * 5)];
    const tot = st === "nouvelle" ? null : prices[Math.floor(rnd() * prices.length)];
    const ni = Math.floor(rnd() * names.length);
    store.orders["demo" + i] = {
      number: i + 1, ref: "MR-" + (i + 1), type: types[t], product: prods[t], persons: [6, 8, 10, 12, 15, 20, 30, 50][Math.floor(rnd() * 8)],
      dueDate: ymd(due), mode: rnd() < .25 ? "Livraison (à confirmer)" : "Retrait en boutique", address: "", name: names[ni],
      phone: "2" + String(2000000 + ni * 391177).slice(0, 7), details: det[Math.floor(rnd() * det.length)], status: st,
      source: rnd() < .2 ? "admin" : "site", total: tot, deposit: tot ? Math.round(tot / 3) : null, internalNote: "", createdAt: new Timestamp(created)
    };
    if (store.orders["demo" + i].mode.startsWith("Livraison")) store.orders["demo" + i].address = "Cité Afh 2, Nabeul";
  }
  store.meta = { counter: { n: N } };
  store.__seeded = true; save();
}
export function resetDemo() { try { localStorage.removeItem(KEY); } catch {} store = {}; }
