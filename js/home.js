(async function () {
  const S = window.SITE;
  const { esc, money, toast, friendlyError, waLink } = UI;

  await UI.initChrome();

  // Contact info
  document.getElementById("heroDesc").textContent = S.description;
  const wa = waLink(`Hi ${S.businessName}, I'm interested in your services.`);
  document.getElementById("cWa").href = wa;
  document.getElementById("waFloat").href = wa;
  document.getElementById("cEmail").href = `mailto:${S.email}`;
  document.getElementById("cEmailText").textContent = S.email;
  document.getElementById("cPhone").href = `tel:${S.phone.replace(/\s/g, "")}`;
  document.getElementById("cPhoneText").textContent = S.phone;
  document.getElementById("footTag").textContent = S.tagline + " " + S.description;
  const fm = document.getElementById("fMail"); fm.href = `mailto:${S.email}`; fm.textContent = S.email;
  const ft = document.getElementById("fTel"); ft.href = `tel:${S.phone.replace(/\s/g, "")}`; ft.textContent = S.phone;

  // Services
  const grid = document.getElementById("servicesGrid");
  const select = document.getElementById("fService");
  let services = [];
  try { services = await DB.getServices(); } catch (e) { console.error(e); }

  if (!services.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">Services coming soon. Contact us on WhatsApp for details.</div>`;
  } else {
    grid.innerHTML = services.map((s) => `
      <div class="card service-card">
        <div class="service-icon">${UI.svcIcon(s.icon, 28)}</div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.description)}</p>
        <div class="price">${s.price ? money(s.price) : "Custom quote"} <small>${esc(s.priceNote || "")}</small></div>
        <a href="#apply" class="btn btn-outline" data-pick="${esc(s.id)}">Apply for this</a>
      </div>`).join("");
  }
  select.innerHTML = `<option value="">Select a service...</option>` +
    services.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("") +
    `<option value="custom">Something else / Custom package</option>`;

  grid.addEventListener("click", (e) => {
    const id = e.target.closest("[data-pick]")?.dataset.pick;
    if (id) select.value = id;
  });

  // Prefill when logged in
  const user = await DB.currentUser();
  if (user && !user.isAdmin) {
    document.getElementById("fName").value = user.name || "";
    document.getElementById("fEmail").value = user.email || "";
    document.getElementById("fPhone").value = user.phone || "";
    document.getElementById("applyHint").innerHTML = `Logged in as <b>${esc(user.email)}</b>. You can track this request in <a href="account.html">My Account</a>.`;
  }
  const preset = new URLSearchParams(location.search).get("service");
  if (preset) select.value = preset;

  // Submit
  const form = document.getElementById("applyForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("applyBtn");
    const svc = services.find((s) => s.id === select.value);
    const data = {
      uid: user && !user.isAdmin ? user.uid : null,
      name: document.getElementById("fName").value.trim(),
      business: document.getElementById("fBusiness").value.trim(),
      email: document.getElementById("fEmail").value.trim().toLowerCase(),
      phone: document.getElementById("fPhone").value.trim(),
      serviceId: select.value,
      serviceName: svc ? svc.name : "Custom package",
      budget: document.getElementById("fBudget").value,
      message: document.getElementById("fMessage").value.trim(),
    };
    btn.disabled = true; btn.textContent = "Sending...";
    try {
      await DB.createRequest(data);
      form.reset();
      const m = UI.modal(`
        <div class="center">
          <div class="success-ico">${UI.icon("check", 34)}</div>
          <h2>Application received</h2>
          <p class="muted">Thank you, ${esc(data.name)}. We'll contact you within 24 hours about <b>${esc(data.serviceName)}</b>.</p>
          <div class="hero-cta" style="justify-content:center">
            ${data.uid ? `<a class="btn btn-primary" href="account.html">Track my request</a>`
                       : `<a class="btn btn-primary" href="login.html#signup">Create account to track</a>`}
            <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`Hi, I just applied for ${data.serviceName}. My name is ${data.name}.`)}">Message on WhatsApp</a>
          </div>
        </div>`);
      if (user && !user.isAdmin) { // keep prefill
        document.getElementById("fName").value = user.name || "";
        document.getElementById("fEmail").value = user.email || "";
        document.getElementById("fPhone").value = user.phone || "";
      }
    } catch (err) {
      toast(friendlyError(err), "err");
    } finally {
      btn.disabled = false; btn.textContent = "Submit application";
    }
  });
})();
