(async function () {
  const { esc, money, date, badge, toast, friendlyError, modal, waLink } = UI;
  const S = window.SITE;

  const admin = await UI.requireUser(true);
  if (!admin) return;
  await UI.initChrome();

  const main = document.getElementById("main");
  const state = { tab: "overview", requests: [], users: [], services: [], invoices: [], reqFilter: "all", reqSearch: "", invFilter: "all" };

  const toInput = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : "");
  const fromInput = (v) => (v ? new Date(v + "T00:00:00").getTime() : null);
  const waNum = (p) => String(p || "").replace(/\D/g, "").replace(/^0/, "92"); // local 03xx -> 923xx

  async function loadAll() {
    try {
      const [requests, users, services, invoices] = await Promise.all([
        DB.getRequests(), DB.getUsers(), DB.getServices(true), DB.getInvoices(),
      ]);
      Object.assign(state, { requests, users: users.filter((u) => u.uid !== admin.uid), services, invoices });
    } catch (e) {
      console.error(e);
      toast(friendlyError(e), "err");
    }
    document.getElementById("cntNew").textContent = state.requests.filter((r) => r.status === "new").length;
    render();
  }

  async function run(fn, okMsg) {
    try { await fn(); if (okMsg) toast(okMsg); await loadAll(); }
    catch (e) { console.error(e); toast(friendlyError(e), "err"); }
  }

  /* ---------------- Tabs ---------------- */
  document.getElementById("sidebar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    document.querySelectorAll("#sidebar button").forEach((x) => x.classList.toggle("active", x === b));
    state.tab = b.dataset.tab;
    render();
  });
  const goTab = (t) => document.querySelector(`#sidebar [data-tab="${t}"]`).click();

  function render() {
    ({ overview, requests, clients, services, invoices })[state.tab]();
  }

  /* ---------------- Overview ---------------- */
  function overview() {
    const r = state.requests, inv = state.invoices;
    const paid = inv.filter((i) => i.status === "paid").reduce((s, i) => s + +i.amount, 0);
    const unpaid = inv.filter((i) => i.status !== "paid").reduce((s, i) => s + +i.amount, 0);
    const clientsCount = new Set([...r.map((x) => x.email), ...state.users.map((u) => u.email)]).size;
    const recent = r.slice(0, 6);
    main.innerHTML = `
      <div class="dash-head"><h2>Welcome back, ${esc(admin.name || "Admin")}</h2></div>
      <div class="kpis">
        <div class="kpi"><span>New requests</span><b>${r.filter((x) => x.status === "new").length}</b></div>
        <div class="kpi"><span>In progress</span><b>${r.filter((x) => x.status === "in_progress").length}</b></div>
        <div class="kpi"><span>Total clients</span><b>${clientsCount}</b></div>
        <div class="kpi"><span>Revenue received</span><b>${money(paid)}</b></div>
      </div>
      <div class="kpis">
        <div class="kpi"><span>Completed projects</span><b>${r.filter((x) => x.status === "done").length}</b></div>
        <div class="kpi"><span>Pending payments</span><b>${money(unpaid)}</b></div>
        <div class="kpi"><span>Active services</span><b>${state.services.filter((s) => s.active !== false).length}</b></div>
        <div class="kpi"><span>Invoices</span><b>${inv.length}</b></div>
      </div>
      <div class="dash-head"><h3 style="margin:0">Latest requests</h3><button class="btn btn-sm btn-outline" id="seeAll">See all</button></div>
      ${requestTable(recent)}`;
    document.getElementById("seeAll").onclick = () => goTab("requests");
    bindRequestTable();
  }

  /* ---------------- Requests ---------------- */
  function requestTable(list) {
    if (!list.length) return `<div class="table-wrap"><div class="empty">No requests yet. They will appear here when clients apply on your site.</div></div>`;
    const opts = (cur) => ["new", "in_progress", "done", "cancelled"]
      .map((s) => `<option value="${s}" ${s === cur ? "selected" : ""}>${UI.STATUS[s][0]}</option>`).join("");
    return `<div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Client</th><th>Service</th><th>Budget</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${list.map((r) => `<tr>
        <td>${date(r.createdAt)}</td>
        <td><b>${esc(r.name)}</b>${r.uid ? "" : ` <span class="badge badge-gray">guest</span>`}<br>
            <span class="muted">${esc(r.email)}</span><br>
            <a href="${`https://wa.me/${waNum(r.phone)}`}" target="_blank" rel="noopener">${esc(r.phone)}</a></td>
        <td>${esc(r.serviceName)}${r.business ? `<br><span class="muted">${esc(r.business)}</span>` : ""}</td>
        <td>${esc(r.budget || "-")}</td>
        <td><select data-status="${r.id}">${opts(r.status)}</select></td>
        <td><div class="actions">
          <button class="btn btn-xs btn-outline" data-view="${r.id}">View</button>
          <button class="btn btn-xs btn-outline" data-inv="${r.id}">+ Invoice</button>
          <button class="btn btn-xs btn-danger" data-del="${r.id}">Delete</button>
        </div></td></tr>`).join("")}
      </tbody></table></div>`;
  }

  function bindRequestTable() {
    main.querySelectorAll("[data-status]").forEach((s) =>
      s.addEventListener("change", () => run(() => DB.updateRequest(s.dataset.status, { status: s.value }), "Status updated")));
    main.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => viewRequest(b.dataset.view)));
    main.querySelectorAll("[data-inv]").forEach((b) => (b.onclick = () => {
      const r = state.requests.find((x) => x.id === b.dataset.inv);
      const svc = state.services.find((s) => s.id === r.serviceId);
      invoiceForm({ requestId: r.id, uid: r.uid || null, email: r.email, clientName: r.name, description: r.serviceName, amount: svc ? svc.price : "" });
    }));
    main.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => {
      if (confirm("Delete this request permanently?")) run(() => DB.deleteRequest(b.dataset.del), "Request deleted");
    }));
  }

  function requests() {
    const q = state.reqSearch.toLowerCase();
    const list = state.requests.filter((r) =>
      (state.reqFilter === "all" || r.status === state.reqFilter) &&
      (!q || [r.name, r.email, r.phone, r.serviceName, r.business].join(" ").toLowerCase().includes(q)));
    const chip = (v, t) => `<button class="chip ${state.reqFilter === v ? "active" : ""}" data-f="${v}">${t} (${v === "all" ? state.requests.length : state.requests.filter((r) => r.status === v).length})</button>`;
    main.innerHTML = `
      <div class="dash-head"><h2>Service Requests</h2>
        <input id="reqSearch" placeholder="Search name, email, service..." value="${esc(state.reqSearch)}" style="max-width:280px" /></div>
      <div class="filters" style="margin-bottom:1rem">${chip("all", "All")}${chip("new", "New")}${chip("in_progress", "In Progress")}${chip("done", "Done")}${chip("cancelled", "Cancelled")}</div>
      ${requestTable(list)}`;
    main.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { state.reqFilter = b.dataset.f; requests(); }));
    const si = document.getElementById("reqSearch");
    si.oninput = () => { state.reqSearch = si.value; requests(); const n = document.getElementById("reqSearch"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    bindRequestTable();
  }

  async function viewRequest(id) {
    const r = state.requests.find((x) => x.id === id);
    const privateNote = await DB.getAdminNote(id).catch(() => "");
    const m = modal(`
      <h2>${esc(r.serviceName)}</h2>
      <p>${badge(r.status)} <span class="muted">· ${date(r.createdAt)}</span></p>
      <dl class="detail-list">
        <dt>Name</dt><dd>${esc(r.name)}</dd>
        <dt>Business</dt><dd>${esc(r.business || "-")}</dd>
        <dt>Email</dt><dd><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></dd>
        <dt>Phone</dt><dd>${esc(r.phone)}</dd>
        <dt>Budget</dt><dd>${esc(r.budget || "-")}</dd>
        <dt>Account</dt><dd>${r.uid ? "Registered client" : "Guest"}</dd>
        <dt>Message</dt><dd style="white-space:pre-wrap">${esc(r.message)}</dd>
      </dl>
      <div class="stack" style="margin-top:1.2rem">
        <div><label>Update for client (visible in their account)</label><textarea id="mClient" placeholder="e.g. We've started working on your content calendar.">${esc(r.clientNote || "")}</textarea></div>
        <div><label>Private admin notes (only you see this)</label><textarea id="mAdmin">${esc(privateNote)}</textarea></div>
        <div class="actions">
          <button class="btn btn-primary" id="mSave">Save notes</button>
          <a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${waNum(r.phone)}?text=${encodeURIComponent(`Hi ${r.name}, this is ${S.businessName} regarding your ${r.serviceName} request.`)}">WhatsApp client</a>
        </div>
      </div>`);
    m.el.querySelector("#mSave").onclick = async () => {
      await run(async () => {
        await DB.updateRequest(id, { clientNote: m.el.querySelector("#mClient").value.trim() });
        await DB.saveAdminNote(id, m.el.querySelector("#mAdmin").value.trim());
      }, "Notes saved");
      m.close();
    };
  }

  /* ---------------- Clients ---------------- */
  function buildClients() {
    const map = new Map();
    const get = (email) => {
      const k = (email || "").toLowerCase();
      if (!map.has(k)) map.set(k, { email: k, name: "", phone: "", registered: false, requests: [], invoices: [], since: Infinity });
      return map.get(k);
    };
    state.users.forEach((u) => { const c = get(u.email); Object.assign(c, { name: u.name, phone: u.phone, registered: true, uid: u.uid }); c.since = Math.min(c.since, u.createdAt || Infinity); });
    state.requests.forEach((r) => { const c = get(r.email); c.requests.push(r); c.name ||= r.name; c.phone ||= r.phone; c.business ||= r.business; c.since = Math.min(c.since, r.createdAt || Infinity); });
    state.invoices.forEach((i) => get(i.email).invoices.push(i));
    return [...map.values()].filter((c) => c.email).sort((a, b) => b.since - a.since);
  }

  function clients() {
    const list = buildClients();
    main.innerHTML = `
      <div class="dash-head"><h2>Clients (${list.length})</h2><input id="cSearch" placeholder="Search clients..." style="max-width:260px" /></div>
      <div id="cTable"></div>`;
    const draw = (q = "") => {
      const rows = list.filter((c) => !q || [c.name, c.email, c.phone, c.business].join(" ").toLowerCase().includes(q.toLowerCase()));
      document.getElementById("cTable").innerHTML = rows.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Client</th><th>Phone</th><th>Requests</th><th>Billed</th><th>Paid</th><th>Since</th><th></th></tr></thead>
        <tbody>${rows.map((c, i) => {
          const billed = c.invoices.reduce((s, x) => s + +x.amount, 0);
          const paid = c.invoices.filter((x) => x.status === "paid").reduce((s, x) => s + +x.amount, 0);
          return `<tr>
            <td><b>${esc(c.name || "-")}</b> ${c.registered ? `<span class="badge badge-green">account</span>` : `<span class="badge badge-gray">guest</span>`}<br><span class="muted">${esc(c.email)}</span>${c.business ? `<br><span class="muted">${esc(c.business)}</span>` : ""}</td>
            <td>${c.phone ? `<a href="https://wa.me/${waNum(c.phone)}" target="_blank" rel="noopener">${esc(c.phone)}</a>` : "-"}</td>
            <td>${c.requests.length}</td><td>${money(billed)}</td><td>${money(paid)}</td>
            <td>${date(c.since === Infinity ? null : c.since)}</td>
            <td><button class="btn btn-xs btn-outline" data-client="${esc(c.email)}">Details</button></td></tr>`;
        }).join("")}</tbody></table></div>` : `<div class="table-wrap"><div class="empty">No clients yet.</div></div>`;
      document.querySelectorAll("[data-client]").forEach((b) => (b.onclick = () => clientDetails(list.find((c) => c.email === b.dataset.client))));
    };
    draw();
    document.getElementById("cSearch").oninput = (e) => draw(e.target.value);
  }

  function clientDetails(c) {
    modal(`
      <h2>${esc(c.name || c.email)}</h2>
      <dl class="detail-list">
        <dt>Email</dt><dd>${esc(c.email)}</dd><dt>Phone</dt><dd>${esc(c.phone || "-")}</dd>
        <dt>Business</dt><dd>${esc(c.business || "-")}</dd><dt>Account</dt><dd>${c.registered ? "Registered" : "Guest (no account)"}</dd>
      </dl>
      <h3 style="margin-top:1.4rem">Requests</h3>
      ${c.requests.length ? c.requests.map((r) => `<p>${badge(r.status)} <b>${esc(r.serviceName)}</b> <span class="muted">· ${date(r.createdAt)}</span></p>`).join("") : `<p class="muted">None</p>`}
      <h3>Invoices</h3>
      ${c.invoices.length ? c.invoices.map((i) => `<p>${badge(i.status)} <b>${money(i.amount)}</b> - ${esc(i.description)} <span class="muted">· ${date(i.createdAt)}</span></p>`).join("") : `<p class="muted">None</p>`}`);
  }

  /* ---------------- Services ---------------- */
  function services() {
    const list = state.services;
    main.innerHTML = `
      <div class="dash-head"><h2>Services & Pricing</h2>
        <div class="actions">${list.length ? "" : `<button class="btn btn-outline" id="seed">Load default services</button>`}
        <button class="btn btn-primary" id="addSvc">+ Add service</button></div></div>
      <p class="muted">These appear on your public website. Changes are live immediately.</p>
      ${list.length ? `<div class="table-wrap"><table>
        <thead><tr><th>#</th><th>Service</th><th>Price</th><th>Visible</th><th>Actions</th></tr></thead>
        <tbody>${list.map((s) => `<tr>
          <td>${esc(s.order ?? "")}</td>
          <td><b>${esc(s.name)}</b><br><span class="muted">${esc(s.description)}</span></td>
          <td style="white-space:nowrap">${s.price ? money(s.price) : "Custom"} <span class="muted">${esc(s.priceNote || "")}</span></td>
          <td>${s.active !== false ? `<span class="badge badge-green">Shown</span>` : `<span class="badge badge-gray">Hidden</span>`}</td>
          <td><div class="actions"><button class="btn btn-xs btn-outline" data-edit="${s.id}">Edit</button><button class="btn btn-xs btn-danger" data-sdel="${s.id}">Delete</button></div></td>
        </tr>`).join("")}</tbody></table></div>` : `<div class="table-wrap"><div class="empty">No services yet.</div></div>`}`;
    document.getElementById("addSvc").onclick = () => serviceForm({ order: list.length + 1, active: true });
    const seed = document.getElementById("seed");
    if (seed) seed.onclick = () => run(async () => { for (const s of window.DEFAULT_SERVICES) await DB.saveService({ ...s }); }, "Default services added");
    main.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => serviceForm(list.find((s) => s.id === b.dataset.edit))));
    main.querySelectorAll("[data-sdel]").forEach((b) => (b.onclick = () => {
      if (confirm("Delete this service?")) run(() => DB.deleteService(b.dataset.sdel), "Service deleted");
    }));
  }

  function serviceForm(s) {
    const m = modal(`
      <h2>${s.id ? "Edit" : "Add"} service</h2>
      <form class="form-grid" id="svcForm">
        <div class="full"><label>Service name *</label><input name="name" required value="${esc(s.name || "")}" /></div>
        <div><label>Icon</label><select name="icon">${UI.ICON_NAMES.map((n) => `<option value="${n}" ${n === s.icon ? "selected" : ""}>${n}</option>`).join("")}</select></div>
        <div><label>Display order</label><input name="order" type="number" value="${esc(s.order ?? 1)}" /></div>
        <div><label>Price (${esc(S.currency)}) - 0 = custom quote</label><input name="price" type="number" min="0" value="${esc(s.price ?? 0)}" /></div>
        <div><label>Price note</label><input name="priceNote" placeholder="/ month, starting..." value="${esc(s.priceNote || "")}" /></div>
        <div class="full"><label>Description *</label><textarea name="description" required>${esc(s.description || "")}</textarea></div>
        <label class="check full"><input type="checkbox" name="active" ${s.active !== false ? "checked" : ""} /> Show on website</label>
        <div class="full"><button class="btn btn-primary" type="submit">Save service</button></div>
      </form>`);
    m.el.querySelector("#svcForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target.elements;
      const data = {
        ...(s.id ? { id: s.id } : {}),
        name: f.name.value.trim(), icon: f.icon.value.trim(), order: Number(f.order.value) || 0,
        price: Number(f.price.value) || 0, priceNote: f.priceNote.value.trim(),
        description: f.description.value.trim(), active: f.active.checked,
      };
      await run(() => DB.saveService(data), "Service saved");
      m.close();
    };
  }

  /* ---------------- Invoices ---------------- */
  function invoices() {
    const all = state.invoices;
    const list = all.filter((i) => state.invFilter === "all" || i.status === state.invFilter);
    const sum = (arr) => arr.reduce((s, i) => s + +i.amount, 0);
    const chip = (v, t) => `<button class="chip ${state.invFilter === v ? "active" : ""}" data-if="${v}">${t}</button>`;
    main.innerHTML = `
      <div class="dash-head"><h2>Payments & Invoices</h2><button class="btn btn-primary" id="addInv">+ New invoice</button></div>
      <div class="kpis">
        <div class="kpi"><span>Total billed</span><b>${money(sum(all))}</b></div>
        <div class="kpi"><span>Received</span><b style="color:#15803d">${money(sum(all.filter((i) => i.status === "paid")))}</b></div>
        <div class="kpi"><span>Outstanding</span><b style="color:#b91c1c">${money(sum(all.filter((i) => i.status !== "paid")))}</b></div>
        <div class="kpi"><span>Overdue</span><b>${all.filter((i) => i.status !== "paid" && i.dueDate && i.dueDate < Date.now()).length}</b></div>
      </div>
      <div class="filters" style="margin-bottom:1rem">${chip("all", "All")}${chip("unpaid", "Unpaid")}${chip("paid", "Paid")}</div>
      ${list.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Invoice</th><th>Client</th><th>Description</th><th>Amount</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${list.map((i) => `<tr>
          <td><b>#${esc(i.number || i.id.slice(0, 6))}</b><br><span class="muted">${date(i.createdAt)}</span></td>
          <td>${esc(i.clientName)}<br><span class="muted">${esc(i.email)}</span></td>
          <td>${esc(i.description)}</td>
          <td><b>${money(i.amount)}</b></td>
          <td>${date(i.dueDate)}${i.status !== "paid" && i.dueDate && i.dueDate < Date.now() ? `<br><span class="badge badge-red">overdue</span>` : ""}</td>
          <td>${badge(i.status)}${i.paidAt ? `<br><span class="muted" style="font-size:.8rem">${date(i.paidAt)}${i.method ? " · " + esc(i.method) : ""}</span>` : ""}</td>
          <td><div class="actions">
            <button class="btn btn-xs btn-outline" data-toggle="${i.id}">${i.status === "paid" ? "Mark unpaid" : "Mark paid"}</button>
            <button class="btn btn-xs btn-outline" data-iedit="${i.id}">Edit</button>
            <button class="btn btn-xs btn-outline" data-print="${i.id}">Print</button>
            <button class="btn btn-xs btn-danger" data-idel="${i.id}">Delete</button>
          </div></td></tr>`).join("")}</tbody></table></div>` : `<div class="table-wrap"><div class="empty">No invoices. Create one here or from a request ("+ Invoice").</div></div>`}`;
    document.getElementById("addInv").onclick = () => invoiceForm({});
    main.querySelectorAll("[data-if]").forEach((b) => (b.onclick = () => { state.invFilter = b.dataset.if; invoices(); }));
    const find = (id) => all.find((i) => i.id === id);
    main.querySelectorAll("[data-toggle]").forEach((b) => (b.onclick = () => {
      const i = find(b.dataset.toggle);
      const paid = i.status !== "paid";
      run(() => DB.saveInvoice({ id: i.id, status: paid ? "paid" : "unpaid", paidAt: paid ? Date.now() : null }), paid ? "Marked as paid" : "Marked as unpaid");
    }));
    main.querySelectorAll("[data-iedit]").forEach((b) => (b.onclick = () => invoiceForm(find(b.dataset.iedit))));
    main.querySelectorAll("[data-print]").forEach((b) => (b.onclick = () => printInvoice(find(b.dataset.print))));
    main.querySelectorAll("[data-idel]").forEach((b) => (b.onclick = () => {
      if (confirm("Delete this invoice?")) run(() => DB.deleteInvoice(b.dataset.idel), "Invoice deleted");
    }));
  }

  function invoiceForm(inv) {
    const clientsList = buildClients();
    const nextNo = "INV-" + String(state.invoices.length + 1).padStart(4, "0");
    const m = modal(`
      <h2>${inv.id ? "Edit" : "New"} invoice</h2>
      <form class="form-grid" id="invForm">
        <div class="full"><label>Client *</label>
          <select name="client" required>
            <option value="">Select client...</option>
            ${clientsList.map((c) => `<option value="${esc(c.email)}" ${c.email === (inv.email || "").toLowerCase() ? "selected" : ""}>${esc(c.name || c.email)} - ${esc(c.email)}</option>`).join("")}
          </select></div>
        <div><label>Invoice number</label><input name="number" value="${esc(inv.number || nextNo)}" /></div>
        <div><label>Amount (${esc(S.currency)}) *</label><input name="amount" type="number" min="0" required value="${esc(inv.amount ?? "")}" /></div>
        <div class="full"><label>Description *</label><input name="description" required value="${esc(inv.description || "")}" /></div>
        <div><label>Due date</label><input name="dueDate" type="date" value="${toInput(inv.dueDate || Date.now() + 7 * 864e5)}" /></div>
        <div><label>Status</label><select name="status"><option value="unpaid">Unpaid</option><option value="paid" ${inv.status === "paid" ? "selected" : ""}>Paid</option></select></div>
        <div class="full"><label>Payment method (when paid)</label><input name="method" placeholder="Bank transfer, JazzCash, EasyPaisa, Cash..." value="${esc(inv.method || "")}" /></div>
        <div class="full"><button class="btn btn-primary" type="submit">Save invoice</button></div>
      </form>`);
    m.el.querySelector("#invForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target.elements;
      const c = clientsList.find((x) => x.email === f.client.value);
      const status = f.status.value;
      const data = {
        ...(inv.id ? { id: inv.id } : {}),
        requestId: inv.requestId || null,
        uid: c.uid || inv.uid || c.requests.find((r) => r.uid)?.uid || null,
        email: c.email, clientName: c.name || c.email,
        number: f.number.value.trim(), amount: Number(f.amount.value) || 0,
        description: f.description.value.trim(), dueDate: fromInput(f.dueDate.value),
        status, method: f.method.value.trim(),
        paidAt: status === "paid" ? inv.paidAt || Date.now() : null,
      };
      await run(() => DB.saveInvoice(data), "Invoice saved");
      m.close();
      if (state.tab !== "invoices") goTab("invoices");
    };
  }

  function printInvoice(i) {
    const w = window.open("", "_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Invoice ${esc(i.number || "")}</title>
      <style>body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;color:#0f172a;padding:0 20px}
      .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #6d28d9;padding-bottom:20px}
      h1{margin:0;color:#6d28d9}table{width:100%;border-collapse:collapse;margin:30px 0}td,th{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left}
      .total{font-size:1.4rem;font-weight:800;text-align:right}.muted{color:#64748b}.status{display:inline-block;padding:4px 12px;border-radius:99px;font-weight:700;
      background:${i.status === "paid" ? "#dcfce7;color:#15803d" : "#fee2e2;color:#b91c1c"}}</style></head><body>
      <div class="top"><div><h1>${esc(S.businessName)}</h1><div class="muted">${esc(S.email)}<br>${esc(S.phone)}</div></div>
      <div style="text-align:right"><h2 style="margin:0">INVOICE</h2><div>#${esc(i.number || i.id)}</div><div class="muted">Date: ${date(i.createdAt)}<br>Due: ${date(i.dueDate)}</div></div></div>
      <p><b>Bill to:</b><br>${esc(i.clientName)}<br>${esc(i.email)}</p>
      <table><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody><tr><td>${esc(i.description)}</td><td style="text-align:right">${money(i.amount)}</td></tr></tbody></table>
      <div class="total">Total: ${money(i.amount)}</div>
      <p>Status: <span class="status">${i.status === "paid" ? "PAID" : "UNPAID"}</span></p>
      <p class="muted" style="margin-top:40px">Thank you for your business!</p>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  loadAll();
})();
