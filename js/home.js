(async function () {
  const S = window.SITE;
  const { esc, money, toast, friendlyError, waLink } = UI;

  await UI.initChrome();

  // Contact info
  document.getElementById("heroDesc").textContent = S.description;
  const wa = waLink(`Hi ${S.businessName}, I'm interested in your services.`);
  document.getElementById("cWa").href = wa;
  document.getElementById("waFloat").href = wa;
  ["heroWa", "svcWa", "fWa"].forEach((id) => { const el = document.getElementById(id); if (el) el.href = wa; });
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

  if (grid && services.length) {
    grid.innerHTML = services.map((s) => `
      <div class="card service-card">
        <div class="service-icon">${UI.svcIcon(s.icon, 28)}</div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.description)}</p>
        <div class="price">${s.price ? money(s.price) : "Custom quote"} <small>${esc(s.priceNote || "")}</small></div>
        <a href="#apply" class="btn btn-outline" data-pick="${esc(s.id)}">Apply for this</a>
      </div>`).join("");
  }
  const offers = ["Starter Plan", "Growth Plan", "Premium Plan", "Social Media Management Only",
    "Graphic Designing", "CSR - Customer Support", "Logistics Handling", "Meta Ads management",
    "Google Ads management", "TikTok Ads management", "Small Product Shoot", "Model Shoot",
    "Shopify Store", "Landing Page website", "Business Website", "Custom Website / Web App"];
  select.innerHTML = `<option value="">Select a service...</option>` +
    offers.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join("") +
    `<option value="custom">Something else / Custom package</option>`;

  grid?.addEventListener("click", (e) => {
    const id = e.target.closest("[data-pick]")?.dataset.pick;
    if (id) select.value = id;
  });

  // Pricing plan buttons: preselect Custom package + prefill the message
  document.querySelectorAll("[data-plan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      select.value = "custom";
      const msg = document.getElementById("fMessage");
      msg.value = `I want the ${btn.dataset.plan}. Please share the next steps.`;
    });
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
      serviceName: svc ? svc.name : (select.value === "custom" ? "Custom package" : select.value),
      budget: document.getElementById("fBudget").value,
      message: document.getElementById("fMessage").value.trim(),
    };
    btn.disabled = true; btn.textContent = "Sending...";
    try {
      await DB.createRequest(data);
      form.reset();
      // Until Firebase is connected, a submitted form only exists in the
      // visitor's own browser, so hand the full details to WhatsApp instead
      // of claiming the application was received.
      const isDemo = DB.mode !== "firebase";
      const waText = [
        `Hi ${S.businessName}, I want to apply for ${data.serviceName}.`,
        `Name: ${data.name}`,
        data.business ? `Business: ${data.business}` : "",
        data.phone ? `Phone: ${data.phone}` : "",
        data.email ? `Email: ${data.email}` : "",
        data.budget ? `Budget: ${data.budget}` : "",
        data.message ? `Message: ${data.message}` : "",
      ].filter(Boolean).join("\n");
      const m = UI.modal(`
        <div class="center">
          <div class="success-ico">${UI.icon("check", 34)}</div>
          <h2>${isDemo ? "One last step" : "Application received"}</h2>
          <p class="muted">${isDemo
            ? `Thank you, ${esc(data.name)}. Tap the button below to send your <b>${esc(data.serviceName)}</b> application to us on WhatsApp — that is how we receive it.`
            : `Thank you, ${esc(data.name)}. We'll contact you within 24 hours about <b>${esc(data.serviceName)}</b>.`}</p>
          <div class="hero-cta" style="justify-content:center">
            <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(waText)}">${isDemo ? "Send application on WhatsApp" : "Message on WhatsApp"}</a>
            ${data.uid ? `<a class="btn btn-primary" href="account.html">Track my request</a>`
                       : (isDemo ? "" : `<a class="btn btn-primary" href="login.html#signup">Create account to track</a>`)}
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

/* Scroll ribbon: draw the line as the visitor scrolls into the footer. */
(function () {
  var section = document.querySelector(".scroll-ribbon");
  if (!section) return;
  var path = section.querySelector(".ribbon-path");
  var copy = section.querySelector(".ribbon-copy");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function update() {
    if (reduce) { path.style.strokeDashoffset = "0"; copy.style.opacity = "1"; return; }
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var sectionTop = section.getBoundingClientRect().top + window.scrollY;
    var maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    var start = sectionTop - vh;
    var progress = clamp((window.scrollY - start) / Math.max(1, maxScroll - start));
    path.style.strokeDashoffset = String(100 * (1 - progress));
    var copyProgress = clamp((progress - 0.52) / 0.34);
    copy.style.opacity = String(copyProgress);
    copy.style.transform = "translateY(" + String(18 * (1 - copyProgress)) + "px)";
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();

/* Reveal sections/cards gently as they scroll into view. */
(function () {
  var els = document.querySelectorAll(".section-head, .card, .value, .faq, .hero-card");
  if (!els.length || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  els.forEach(function (el, i) {
    el.classList.add("reveal");
    el.style.transitionDelay = String((i % 3) * 60) + "ms";
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  els.forEach(function (el) { io.observe(el); });
})();

/* Customer reviews: star rating + one line, shown under Contact. */
(function () {
  const listEl = document.getElementById("reviewsList");
  const summaryEl = document.getElementById("reviewSummary");
  const btns = document.querySelectorAll(".write-review-btn");
  if (!listEl || !btns.length || !window.DB) return;
  const esc = window.UI.esc;
  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

  async function render() {
    let reviews = [];
    try { reviews = await DB.getReviews(); } catch (e) { console.error(e); }
    if (!reviews.length) { listEl.innerHTML = `<div class="empty" style="grid-column:1/-1;text-align:center">No reviews yet — be the first to write one.</div>`; return; }
    const avg = reviews.reduce((a, r) => a + (r.stars || 0), 0) / reviews.length;
    const summaryText = `${stars(Math.round(avg))} ${avg.toFixed(1)} from ${reviews.length} review${reviews.length === 1 ? "" : "s"}`;
    if (summaryEl) summaryEl.textContent = summaryText;
    const sectionSummary = document.getElementById("reviewsSummary");
    if (sectionSummary) sectionSummary.textContent = summaryText;
    listEl.innerHTML = reviews.map((r) => `
      <div class="card review-card">
        <div class="review-stars">${stars(Math.max(1, Math.min(5, r.stars || 5)))}</div>
        <p class="review-text">“${esc(r.text)}”</p>
        <div class="review-name">— ${esc(r.name)}</div>
      </div>`).join("");
  }
  render();

  btns.forEach((btn) => btn.addEventListener("click", () => {
    let picked = 5;
    const m = UI.modal(`
      <h3 style="margin-top:0">Write a review</h3>
      <label>Your name</label>
      <input id="rvName" maxlength="60" placeholder="e.g. Ahmed Raza" style="width:100%;margin:0.35rem 0 0.9rem" />
      <label>Your rating</label>
      <div class="star-row" id="rvStars">${[1,2,3,4,5].map((n) => `<button type="button" class="star-btn on" data-star="${n}" aria-label="${n} stars">★</button>`).join("")}</div>
      <label>One line about your experience</label>
      <input id="rvText" maxlength="200" placeholder="e.g. Great service, our sales grew in one month!" style="width:100%;margin:0.35rem 0 1rem" />
      <button id="rvSubmit" class="btn btn-primary" type="button" style="width:100%;justify-content:center">Submit review</button>`);
    const paint = () => m.el.querySelectorAll(".star-btn").forEach((s) => s.classList.toggle("on", +s.dataset.star <= picked));
    m.el.querySelector("#rvStars").addEventListener("click", (e) => {
      const n = e.target.closest("[data-star]")?.dataset.star;
      if (n) { picked = +n; paint(); }
    });
    m.el.querySelector("#rvSubmit").addEventListener("click", async () => {
      const name = m.el.querySelector("#rvName").value.trim();
      const text = m.el.querySelector("#rvText").value.trim();
      if (!name || !text) { UI.toast("Please add your name and one line.", "err"); return; }
      const submit = m.el.querySelector("#rvSubmit");
      submit.disabled = true; submit.textContent = "Submitting...";
      try {
        await DB.addReview({ name, text, stars: picked });
        m.close();
        UI.toast("Thank you! Your review is live.");
        render();
      } catch (e) {
        console.error(e);
        submit.disabled = false; submit.textContent = "Submit review";
        UI.toast("Could not submit. Please try again.", "err");
      }
    });
    }));
})();
