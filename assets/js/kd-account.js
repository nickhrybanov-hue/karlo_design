/* Karlo_design — the account layer for every page (ES module).
   Firebase Authentication (a sign-in link by e-mail, or Google), the profile, certificates, games, orders (Firestore,
   read-only where the rules say so) and the Cloud Functions. The cart lives on this device (IndexedDB), because the
   cut files of a design are too big for a database document; they go to the workshop with the order.
   Pages use window.KDA and listen to the «kda:change» event. */
import cfg from "./fb-config.js";
import {initializeApp, getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, sendSignInLinkToEmail, isSignInWithEmailLink,
  signInWithEmailLink, signOut, connectAuthEmulator, getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs,
  serverTimestamp, connectFirestoreEmulator, getFunctions, httpsCallable, connectFunctionsEmulator} from "./vendor/firebase.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
try{ if(local && new URLSearchParams(location.search).get("emu") === "1") sessionStorage.setItem("kd_emu", "1"); }catch(e){}
const EMU = local && (() => { try{ return sessionStorage.getItem("kd_emu") === "1"; }catch(e){ return false; } })();
const conf = EMU ? {apiKey:"demo-key", authDomain:"localhost", projectId:"demo-karlo", appId:"demo"} : cfg;
const configured = !!(conf && conf.apiKey && conf.projectId);

const ls = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} return null; };
const fire = () => document.dispatchEvent(new CustomEvent("kda:change", {detail:KDA}));

let app, auth, db, fns;
if(configured){
  app = initializeApp(conf); auth = getAuth(app); db = getFirestore(app); fns = getFunctions(app, "europe-west1");
  if(EMU){ connectAuthEmulator(auth, "http://127.0.0.1:9099", {disableWarnings:true}); connectFirestoreEmulator(db, "127.0.0.1", 8080); connectFunctionsEmulator(fns, "127.0.0.1", 5001); }
}

/* ---------- the cart on this device ---------- */
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open("kd", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("cart", {keyPath:"id"});
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => { const d = await idb(); return new Promise((res, rej) => {
  const t = d.transaction("cart", mode), st = t.objectStore("cart"), out = fn(st);
  t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };
const cart = {
  list: () => tx("readonly", st => st.getAll()).then(a => (a || []).sort((x, y) => x.at - y.at)),
  add: async item => { const it = Object.assign({id:Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at:Date.now(), qty:1}, item);
    await tx("readwrite", st => st.put(it)); cart.ping(); return it; },
  qty: async (id, q) => { const a = await cart.list(), it = a.find(x => x.id === id); if(!it) return; it.qty = Math.max(1, Math.min(500, q | 0)); await tx("readwrite", st => st.put(it)); cart.ping(); },
  remove: async id => { await tx("readwrite", st => st.delete(id)); cart.ping(); },
  clear: async () => { await tx("readwrite", st => st.clear()); cart.ping(); },
  count: async () => (await cart.list()).reduce((n, x) => n + 1, 0),
  ping: () => { document.dispatchEvent(new Event("kda:cart")); }
};

/* ---------- the account ---------- */
const KDA = window.KDA = {
  configured, emu:EMU, user:null, profile:null, admin:false, ready:null, cart,
  /* prices the site knows: a keychain; a box is priced by the workshop */
  PRICE:{keychain:2, walnut:4},
  async sendLink(email){
    const url = new URL("account.html", location.href); url.search = ""; url.hash = "";
    if(EMU) url.searchParams.set("emu", "1");
    await sendSignInLinkToEmail(auth, email, {url:url.href, handleCodeInApp:true});
    ls("kd_signin_email", email);
  },
  linkPending: () => configured && isSignInWithEmailLink(auth, location.href),
  linkEmail: () => ls("kd_signin_email"),
  async finishLink(email){
    await signInWithEmailLink(auth, email, location.href);
    ls("kd_signin_email", null);
    history.replaceState(null, "", location.pathname + (EMU ? "?emu=1" : "") + location.hash);
  },
  google: () => signInWithPopup(auth, new GoogleAuthProvider()),
  signOut: () => signOut(auth),
  /* consent is given before signing in; the profile is created with it */
  consent: () => ls("kd_consent", String(Date.now())),
  async createProfile(extra){
    const u = auth.currentUser; if(!u) throw new Error("auth");
    const data = Object.assign({name:(u.displayName || "").slice(0, 80), phone:"", email:u.email || "", address:{street:"", zip:"", city:"", country:""},
      lang:(window.KD && KD.lang) || "en", consentAt:serverTimestamp(), createdAt:serverTimestamp()}, extra || {});
    await setDoc(doc(db, "users", u.uid), data);
    ls("kd_consent", null);
    await KDA.reload();
  },
  async saveProfile(p){
    const u = auth.currentUser; if(!u) throw new Error("auth");
    const a = p.address || {};
    await updateDoc(doc(db, "users", u.uid), {name:String(p.name || "").slice(0, 80), phone:String(p.phone || "").slice(0, 40),
      address:{street:String(a.street || "").slice(0, 120), zip:String(a.zip || "").slice(0, 16), city:String(a.city || "").slice(0, 60), country:String(a.country || "").slice(0, 60)},
      lang:(window.KD && KD.lang) || "en", updatedAt:serverTimestamp()});
    await KDA.reload();
  },
  async reload(){
    const u = auth && auth.currentUser;
    KDA.user = u ? {uid:u.uid, email:u.email || "", name:u.displayName || ""} : null;
    KDA.profile = null; KDA.admin = false;
    if(u){
      const s = await getDoc(doc(db, "users", u.uid)).catch(() => null);
      KDA.profile = s && s.exists() ? s.data() : null;
      if(!KDA.profile && ls("kd_consent")){ await KDA.createProfile(); return; }
      const a = await getDoc(doc(db, "admins", u.uid)).catch(() => null);
      KDA.admin = !!(a && a.exists());
    }
    fire();
  },
  async mine(col){
    const u = auth.currentUser; if(!u) return [];
    const q = await getDocs(query(collection(db, col), where("uid", "==", u.uid)));
    return q.docs.map(d => Object.assign({id:d.id}, d.data()));
  },
  /* certificate status: active / used / expired */
  state: c => c.status === "used" ? "used" : (c.expiresAt && c.expiresAt.toMillis() < Date.now() ? "expired" : "active"),
  async activeCerts(){ return (await KDA.mine("certs")).filter(c => KDA.state(c) === "active"); },
  call: (name, data) => httpsCallable(fns, name)(data).then(r => r.data),
  db:() => db, fs:{doc, getDoc, getDocs, setDoc, collection, query, where, updateDoc, serverTimestamp},
  /* Workshop studio (studio.html): the children of this account and the stars the master gave them.
     users/{uid}/kids/{kid} — written by the parent; …/stars/{id} — written only by the admin (see firestore.rules). */
  kids:{
    async list(){
      const u = auth && auth.currentUser; if(!u) return [];
      const q = await getDocs(collection(db, "users", u.uid, "kids"));
      return q.docs.map(d => Object.assign({id:d.id}, d.data())).filter(k => !k.gone);
    },
    async save(k){
      const u = auth.currentUser; if(!u) throw new Error("auth");
      const data = {nick:String(k.nick || "").slice(0, 16), age:Math.max(0, Math.min(18, k.age | 0)), progress:k.progress || {}, gone:!!k.gone, updatedAt:serverTimestamp()};
      await setDoc(doc(db, "users", u.uid, "kids", k.id), data, {merge:true});
    },
    async stars(kid, uid){
      const id = uid || (auth.currentUser && auth.currentUser.uid); if(!id) return [];
      const q = await getDocs(collection(db, "users", id, "kids", kid, "stars"));
      return q.docs.map(d => Object.assign({id:d.id}, d.data()));
    }
  }
};
KDA.ready = new Promise(res => {
  if(!configured){ res(); setTimeout(fire); return; }
  let first = true;
  onAuthStateChanged(auth, async () => { await KDA.reload(); if(first){ first = false; res(); } });
});
