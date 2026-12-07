/* Shared UI helpers used on every page */
(function () {
  const S = window.SITE;

  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => `${S.currency} ${Number(n || 0).toLocaleString()}`;
  const date = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "-");

  const STATUS = {
    new: ["New", "badge-blue"],
    in_progress: ["In Progress", "badge-amber"],
    done: ["Done", "badge-green"],
    cancelled: ["Cancelled", "badge-gray"],
    unpaid: ["Unpaid", "badge-red"],
    paid: ["Paid", "badge-green"],
  };
  const badge = (s) => { const [t, c] = STATUS[s] || [s, "badge-gray"]; return `<span class="badge ${c}">${esc(t)}</span>`; };

  function toast(msg, type = "ok") {
    let box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.classList.add("hide"), 3200);
    setTimeout(() => el.remove(), 3700);
  }

  function friendlyError(e) {
    const m = (e && (e.code || e.message)) || String(e);
    const map = {
      "auth/invalid-credential": "Wrong email or password.",
      "auth/wrong-password": "Wrong email or password.",
      "auth/user-not-found": "No account found with this email.",
      "auth/email-already-in-use": "An account with this email already exists.",
      "auth/weak-password": "Password must be at least 6 characters.",
      "auth/invalid-email": "Please enter a valid email.",
      "permission-denied": "You don't have permission to do that.",
    };
    return map[e && e.code] || (e && e.message) || m;
  }

  function modal(html) {
    const wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.innerHTML = `<div class="modal"><button class="modal-x" aria-label="Close">&times;</button>${html}</div>`;
    const close = () => wrap.remove();
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.classList.contains("modal-x")) close(); });
    document.body.appendChild(wrap);
    return { el: wrap.querySelector(".modal"), close };
  }


  /* Line icons (replace emojis). Use UI.icon("name"). */
  const P = {
    social: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    seo: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    ads: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    content: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    design: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.7-1.6-.7-2.6c0-1 .8-1.4 1.7-1.4H17a4 4 0 0 0 4-4c0-4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    web: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    track: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    inbox: '<path d="M3 13h5l1 3h6l1-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    tools: '<path d="M14.5 6.5a4 4 0 0 0 5 5L10 21l-3-3 9.5-9.5z"/><path d="M14.5 6.5 17 4l3 3-2.5 2.5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    whatsapp: '<path d="M3 21l1.6-5A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-2-2.2-1-1 .8a4.5 4.5 0 0 1-2-2l.8-1-1-2.2z"/>',
  };
  const icon = (name, size = 24) =>
    `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.star}</svg>`;
  const ICON_NAMES = ["social", "seo", "ads", "content", "design", "web", "chart", "target", "bolt", "chat", "shield", "star"];
  const svcIcon = (v, size) => icon(P[v] ? v : "star", size); // old emoji values fall back to a star

  /* Brand mark: uploaded logo file if present, otherwise a monogram + name */
  function monogram() {
    return `<span class="logo-mark"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 12 4l8 16M7.5 14h9"/></svg></span>`;
  }
  function renderLogo() {
    document.querySelectorAll("[data-logo]").forEach((a) => {
      const fallback = () => { a.innerHTML = monogram() + `<span class="logo-text">${esc(S.businessName)}</span>`; };
      if (!S.logo) return fallback();
      const img = new Image();
      img.alt = S.businessName;
      img.className = "logo-img";
      img.onload = () => { a.innerHTML = ""; a.appendChild(img); const t = document.createElement("span"); t.className = "logo-text"; t.textContent = S.businessName; a.appendChild(t); };
      img.onerror = fallback;
      fallback();
      img.src = S.logo;
    });
  }

  const waLink = (text = "") => `https://wa.me/${S.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

  /* Header + footer + demo banner, filled automatically */
  async function initChrome() {
    renderLogo();
    document.querySelectorAll("[data-biz]").forEach((el) => (el.textContent = S.businessName));
    document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon, +el.dataset.size || 24)));
    document.title = document.title.replace("{biz}", S.businessName);

    const slot = document.getElementById("nav-auth");
    if (slot) {
      const u = await DB.currentUser();
      slot.innerHTML = u
        ? `<a class="btn btn-sm btn-ghost" href="${u.isAdmin ? "admin.html" : "account.html"}">${u.isAdmin ? "Admin" : "My Account"}</a>
           <button class="btn btn-sm btn-outline" id="logoutBtn">Log out</button>`
        : `<a class="btn btn-sm btn-ghost" href="login.html">Log in</a><a class="btn btn-sm btn-primary" href="login.html#signup">Sign up</a>`;
      const lo = document.getElementById("logoutBtn");
      if (lo) lo.onclick = async () => { await DB.signOut(); location.href = "index.html"; };
    }

    const burger = document.getElementById("burger");
    if (burger) burger.onclick = () => document.body.classList.toggle("nav-open");
    document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => document.body.classList.remove("nav-open")));

    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* Redirect helpers for protected pages */
  async function requireUser(adminOnly = false) {
    const u = await DB.currentUser();
    if (!u) { location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop()); return null; }
    if (adminOnly && !u.isAdmin) { location.href = "account.html"; return null; }
    return u;
  }

  window.UI = { icon, svcIcon, ICON_NAMES, esc, money, date, badge, toast, friendlyError, modal, waLink, initChrome, requireUser, STATUS };
})();
