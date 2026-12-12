/* =========================================================
   DATA LAYER
   One API used by every page. Works with Firebase (live) or
   localStorage (demo mode, before Firebase is configured).
   ========================================================= */
(function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const useFirebase =
    cfg.apiKey && !String(cfg.apiKey).startsWith("PASTE") && typeof firebase !== "undefined";

  const byNewest = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
  const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
  const clean = (o) => JSON.parse(JSON.stringify(o)); // strip undefined

  /* ---------------- FIREBASE MODE ---------------- */
  function firebaseDB() {
    firebase.initializeApp(cfg);
    const auth = firebase.auth();
    const fs = firebase.firestore();
    const col = (n) => fs.collection(n);
    const list = async (q) => (await q.get()).docs.map((d) => ({ id: d.id, ...d.data() }));

    let ready;
    const userReady = new Promise((r) => (ready = r));
    let current = null;

    async function profile(u) {
      if (!u) return null;
      let data = {};
      let isAdmin = false;
      try { const s = await col("users").doc(u.uid).get(); data = s.exists ? s.data() : {}; } catch (e) {}
      try { isAdmin = (await col("admins").doc(u.uid).get()).exists; } catch (e) {}
      return { uid: u.uid, email: u.email, name: data.name || u.displayName || "", phone: data.phone || "", isAdmin };
    }
    auth.onAuthStateChanged(async (u) => { current = await profile(u); ready(current); });

    // Items linked to the user's account OR submitted earlier as a guest with the same email
    async function mine(name, u) {
      const [a, b] = await Promise.all([
        list(col(name).where("uid", "==", u.uid)),
        list(col(name).where("email", "==", (u.email || "").toLowerCase())).catch(() => []),
      ]);
      const map = new Map();
      [...a, ...b].forEach((x) => map.set(x.id, x));
      return [...map.values()].sort(byNewest);
    }

    return {
      mode: "firebase",
      currentUser: async () => { await userReady; return current; },
      async signUp({ name, email, phone, password }) {
        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await cred.user.updateProfile({ displayName: name });
        await col("users").doc(cred.user.uid).set({ name, email, phone: phone || "", createdAt: Date.now() });
        current = await profile(cred.user);
        return current;
      },
      async signIn(email, password) {
        const cred = await auth.signInWithEmailAndPassword(email, password);
        current = await profile(cred.user);
        return current;
      },
      signOut: () => auth.signOut(),
      resetPassword: (email) => auth.sendPasswordResetEmail(email),

      async getServices(all = false) {
        const s = (await list(col("services"))).sort(byOrder);
        if (!s.length && !all) return (window.DEFAULT_SERVICES || []).map((x, i) => ({ id: "default-" + i, ...x }));
        return all ? s : s.filter((x) => x.active !== false);
      },
      async saveService(s) {
        const { id, ...data } = s;
        if (id) await col("services").doc(id).set(clean(data), { merge: true });
        else await col("services").add(clean(data));
      },
      deleteService: (id) => col("services").doc(id).delete(),

      async createRequest(r) {
        await col("requests").add(clean({ ...r, status: "new", createdAt: Date.now() }));
      },
      getRequests: async () => (await list(col("requests"))).sort(byNewest),
      getMyRequests: (u) => mine("requests", u),
      updateRequest: (id, patch) => col("requests").doc(id).update(clean({ ...patch, updatedAt: Date.now() })),
      deleteRequest: (id) => col("requests").doc(id).delete(),
      // Private notes live in an admin-only collection so clients can never read them
      getAdminNote: async (id) => { const s = await col("adminNotes").doc(id).get(); return s.exists ? s.data().text || "" : ""; },
      saveAdminNote: (id, text) => col("adminNotes").doc(id).set({ text, updatedAt: Date.now() }),

      getUsers: async () => (await list(col("users"))).map((u) => ({ uid: u.id, ...u })).sort(byNewest),

      getInvoices: async () => (await list(col("invoices"))).sort(byNewest),
      getMyInvoices: (u) => mine("invoices", u),
      async saveInvoice(inv) {
        const { id, ...data } = inv;
        if (id) await col("invoices").doc(id).set(clean(data), { merge: true });
        else await col("invoices").add(clean({ ...data, createdAt: Date.now() }));
      },
      deleteInvoice: (id) => col("invoices").doc(id).delete(),

      async addReview(r) { await col("reviews").add(clean({ ...r, createdAt: Date.now() })); },
      getReviews: async () => (await list(col("reviews"))).sort(byNewest),
      deleteReview: (id) => col("reviews").doc(id).delete(),
    };
  }

  /* ---------------- DEMO MODE (localStorage) ---------------- */
  function demoDB() {
    const KEY = "agency_demo_db_v1";
    const uid = () => Math.random().toString(36).slice(2, 11);
    function load() {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
      if (!d) {
        d = {
          services: (window.DEFAULT_SERVICES || []).map((s) => ({ id: uid(), ...s })),
          users: [{ uid: "admin", name: "Admin", email: "anas.mughal03701774985@gmail.com", password: "Adzora@2026", phone: "", isAdmin: true, createdAt: Date.now() }],
          requests: [], invoices: [], session: null,
        };
        localStorage.setItem(KEY, JSON.stringify(d));
      }
      return d;
    }
    const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
    const pub = (u) => u && { uid: u.uid, email: u.email, name: u.name, phone: u.phone, isAdmin: !!u.isAdmin, createdAt: u.createdAt };
    const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
    const upsert = (arr, item) => {
      if (item.id) { const i = arr.findIndex((x) => x.id === item.id); if (i >= 0) { arr[i] = { ...arr[i], ...item }; return; } }
      arr.push({ ...item, id: item.id || uid(), createdAt: item.createdAt || Date.now() });
    };

    return {
      mode: "demo",
      currentUser: async () => { const d = load(); return wait(pub(d.users.find((u) => u.uid === d.session))); },
      async signUp({ name, email, phone, password }) {
        const d = load();
        email = email.trim().toLowerCase();
        if (d.users.some((u) => u.email === email)) throw new Error("An account with this email already exists.");
        if ((password || "").length < 6) throw new Error("Password must be at least 6 characters.");
        const u = { uid: uid(), name, email, phone: phone || "", password, createdAt: Date.now() };
        d.users.push(u); d.session = u.uid; save(d);
        return wait(pub(u));
      },
      async signIn(email, password) {
        const d = load();
        const u = d.users.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
        if (!u) throw new Error("Wrong email or password.");
        d.session = u.uid; save(d);
        return wait(pub(u));
      },
      async signOut() { const d = load(); d.session = null; save(d); },
      async resetPassword() { throw new Error("Password reset works after connecting Firebase."); },

      async getServices(all = false) {
        const s = load().services.slice().sort(byOrder);
        return wait(all ? s : s.filter((x) => x.active !== false));
      },
      async saveService(s) { const d = load(); upsert(d.services, s); save(d); },
      async deleteService(id) { const d = load(); d.services = d.services.filter((x) => x.id !== id); save(d); },

      async createRequest(r) { const d = load(); d.requests.push({ ...r, id: uid(), status: "new", createdAt: Date.now() }); save(d); return wait(); },
      getRequests: async () => wait(load().requests.slice().sort(byNewest)),
      getMyRequests: async (u) => wait(load().requests.filter((r) => r.uid === u.uid || r.email === u.email).sort(byNewest)),
      async updateRequest(id, patch) { const d = load(); const r = d.requests.find((x) => x.id === id); if (r) Object.assign(r, patch, { updatedAt: Date.now() }); save(d); },
      async deleteRequest(id) { const d = load(); d.requests = d.requests.filter((x) => x.id !== id); save(d); },
      getAdminNote: async (id) => wait((load().notes || {})[id] || ""),
      async saveAdminNote(id, text) { const d = load(); d.notes = d.notes || {}; d.notes[id] = text; save(d); },

      getUsers: async () => wait(load().users.filter((u) => !u.isAdmin).map(pub).sort(byNewest)),

      getInvoices: async () => wait(load().invoices.slice().sort(byNewest)),
      getMyInvoices: async (u) => wait(load().invoices.filter((i) => i.uid === u.uid || i.email === u.email).sort(byNewest)),
      async saveInvoice(inv) { const d = load(); upsert(d.invoices, inv); save(d); },
      async deleteInvoice(id) { const d = load(); d.invoices = d.invoices.filter((x) => x.id !== id); save(d); },
      async addReview(r) { const d = load(); d.reviews = d.reviews || []; d.reviews.push({ ...r, id: uid(), createdAt: Date.now() }); save(d); return wait(); },
      getReviews: async () => wait((load().reviews || []).slice().sort(byNewest)),
      async deleteReview(id) { const d = load(); d.reviews = (d.reviews || []).filter((x) => x.id !== id); save(d); },
      resetDemo() { localStorage.removeItem(KEY); },
    };
  }

  window.DB = useFirebase ? firebaseDB() : demoDB();
})();
