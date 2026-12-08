/* Karlo_design — the account layer for every page (ES module).
   Firebase Authentication (a sign-in link by e-mail, or Google), the profile, certificates, games, orders (Firestore,
   read-only where the rules say so) and the Cloud Functions. The cart lives on this device (IndexedDB), because the
   cut files of a design are too big for a database document; they go to the workshop with the order.
   Pages use window.KDA and listen to the «kda:change» event. */
import cfg from "./fb-config.js";
import {initializeApp, getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, sendSignInLinkToEmail, isSignInWithEmailLink,
  signInWithEmailLink, signOut, connectAuthEmulator, getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs,
  serverTimestamp, connectFirestoreEmulator, getFunctions, httpsCallable, connectFunctionsEmulator,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile, addDoc, deleteDoc, orderBy} from "./vendor/firebase.js?v=cb1";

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
  /* ---------- Workshop students: sign-up / sign-in with e-mail or phone + password ----------
     A phone number becomes a technical login address (no e-mail is ever sent to it); the real contact is kept in the profile. */
  login(contact){
    const c = String(contact || "").trim();
    if(c.includes("@")) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? {email:c.toLowerCase(), kind:"email", contact:c.toLowerCase()} : null;
    let d = c.replace(/[^\d+]/g, "");
    if(d.startsWith("+")) d = d.slice(1); else if(d.startsWith("00")) d = d.slice(2); else if(d.startsWith("0")) d = "358" + d.slice(1);
    if(!/^\d{8,15}$/.test(d)) return null;
    return {email:"t" + d + "@tel.karlo-design.fi", kind:"phone", contact:"+" + d};
  },
  pw:{
    async join(contact, password, first, last){
      const l = KDA.login(contact); if(!l) throw Object.assign(new Error("contact"), {code:"kd/contact"});
      const cr = await createUserWithEmailAndPassword(auth, l.email, password);
      await updateProfile(cr.user, {displayName:(first + " " + last).trim().slice(0, 80)}).catch(() => {});
      await setDoc(doc(db, "students", cr.user.uid), {first:String(first).slice(0, 40), last:String(last).slice(0, 40), contact:l.contact, kind:l.kind,
        photo:"", lang:(window.KD && KD.lang) || "en", consentAt:serverTimestamp(), createdAt:serverTimestamp()});
      await KDA.reload();
    },
    async login(contact, password){
      const l = KDA.login(contact); if(!l) throw Object.assign(new Error("contact"), {code:"kd/contact"});
      await signInWithEmailAndPassword(auth, l.email, password);
    },
    async reset(contact){
      const l = KDA.login(contact); if(!l || l.kind !== "email") throw Object.assign(new Error("contact"), {code:"kd/reset-phone"});
      await sendPasswordResetEmail(auth, l.email);
    }
  },
  /* students/{uid} — the student's card; …/posts — the class reports (photo inside the document, compressed in the browser);
     …/stars — written only by the master (admin), see firestore.rules */
  student:{
    async get(uid){
      const id = uid || (auth.currentUser && auth.currentUser.uid); if(!id) return null;
      const s = await getDoc(doc(db, "students", id)); return s.exists() ? Object.assign({id}, s.data()) : null;
    },
    async save(p){
      const u = auth.currentUser; if(!u) throw new Error("auth");
      const d = {updatedAt:serverTimestamp()};
      if(p.photo !== undefined) d.photo = String(p.photo).slice(0, 300000);
      if(p.first !== undefined) d.first = String(p.first).slice(0, 40);
      if(p.last !== undefined) d.last = String(p.last).slice(0, 40);
      if(p.motto !== undefined) d.motto = String(p.motto).slice(0, 120);
      await updateDoc(doc(db, "students", u.uid), d);
    },
    async posts(uid){
      const id = uid || (auth.currentUser && auth.currentUser.uid); if(!id) return [];
      const q = await getDocs(query(collection(db, "students", id, "posts"), orderBy("at", "desc")));
      return q.docs.map(d => Object.assign({id:d.id}, d.data()));
    },
    async addPost(p){
      const u = auth.currentUser; if(!u) throw new Error("auth");
      return (await addDoc(collection(db, "students", u.uid, "posts"), {img:p.img, title:String(p.title || "").slice(0, 80),
        text:String(p.text || "").slice(0, 500), day:String(p.day || "").slice(0, 10), at:serverTimestamp()})).id;
    },
    async removePost(id, uid){ const o = uid || auth.currentUser.uid; await deleteDoc(doc(db, "students", o, "posts", id)); },
    async stars(uid){
      const id = uid || (auth.currentUser && auth.currentUser.uid); if(!id) return [];
      const q = await getDocs(collection(db, "students", id, "stars"));
      return q.docs.map(d => Object.assign({id:d.id}, d.data())).sort((a, b) => (a.at ? a.at.toMillis() : 0) - (b.at ? b.at.toMillis() : 0));
    },
    async all(){ const q = await getDocs(collection(db, "students")); return q.docs.map(d => Object.assign({id:d.id}, d.data())); },
    async give(uid, note){ await setDoc(doc(db, "students", uid, "stars", Date.now().toString(36)), {at:serverTimestamp(), note:String(note || "").slice(0, 120), by:"admin"}); },
    async take(uid, id){ await deleteDoc(doc(db, "students", uid, "stars", id)); }
  },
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
