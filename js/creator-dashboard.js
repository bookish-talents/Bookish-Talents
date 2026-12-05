/**
 * Bookish Talents — Creator Dashboard (creator-dashboard.html)
 */
const BT_CREATOR_DASH = {
  data: null,
  categories: [],
  myBids: [],
  bidAllowance: null,
  WELCOME_FLAG_KEY: "BT_WELCOME_CREATOR_POPUP",
  WELCOME_MESSAGE:
    "Yay! Welcome to the Bookish Talents Community! We are so happy and thrilled to have you here. Get started by updating you profile details and start exploring.",

  normalizeProfileLink(raw) {
    const val = String(raw || "").trim();
    if (!val) return "";
    if (/^(javascript|data|vbscript):/i.test(val)) return "";
    if (/^https?:\/\//i.test(val)) return val;
    return `https://${val.replace(/^@/, "")}`;
  },

  async init() {
    const session = BT_API.getSession();
    if (!session || session.role !== "Creator") {
      window.location.href = "login.html";
      return;
    }

    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((btn) => {
      btn.addEventListener("click", () => this.activateSection(btn.dataset.sec));
    });

    const hasWelcomeFlag = sessionStorage.getItem(this.WELCOME_FLAG_KEY) === "1";
    const hashSec = this.getSectionFromHash();
    if (hashSec && document.getElementById(`sec-${hashSec}`)) {
      this.activateSection(hashSec);
    } else if (hasWelcomeFlag && document.getElementById("sec-profile")) {
      this.activateSection("profile");
    }

    window.addEventListener("hashchange", () => {
      const nextSec = this.getSectionFromHash();
      if (nextSec && document.getElementById(`sec-${nextSec}`)) {
        this.activateSection(nextSec);
      }
    });

    document.getElementById("creator-logout-btn").addEventListener("click", async () => {
      try { await BT_API.request("logout", {}); } catch (e) {}
      BT_API.clearSession();
      window.location.href = "index.html";
    });

    this.ensureArtOriginField();
    await this.refresh();
    this.bindWishlistTabs();
    await BT_MESSAGING.initDashboardPane("creator-messages-pane");
    this.bindForms();
    this.showWelcomePopupIfNeeded();
  },

  getSectionFromHash() {
    if (!window.location.hash) return "";
    return window.location.hash.replace(/^#/, "").replace(/^sec-/, "").trim();
  },

  bindWishlistTabs() {
    const tabBtns = document.querySelectorAll("[data-creator-wish-tab]");
    if (!tabBtns.length || !window.BT_WISHLIST) return;
    tabBtns.forEach((btn) => {
      if (btn.dataset.btWishTabBound) return;
      btn.dataset.btWishTabBound = "1";
      btn.addEventListener("click", () => {
        tabBtns.forEach((b) => {
          b.className = "btn btn-sm btn-white";
        });
        btn.className = "btn btn-sm btn-lime";
        BT_WISHLIST.setTab(btn.dataset.creatorWishTab, "creator-wishlist-grid");
      });
    });
  },

  showWelcomePopupIfNeeded() {
    if (sessionStorage.getItem(this.WELCOME_FLAG_KEY) !== "1") return;
    sessionStorage.removeItem(this.WELCOME_FLAG_KEY);

    if (document.getElementById("sec-profile")) {
      this.activateSection("profile");
    }

    const existing = document.getElementById("creator-welcome-modal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "creator-welcome-modal";
    modal.className = "modal-backdrop open";
    modal.style.zIndex = "9999";

    modal.innerHTML = `
      <div class="modal-box" style="max-width:520px; background:var(--color-warm-white); border:2.5px solid var(--color-charcoal); box-shadow:var(--shadow-sticker); text-align:center; padding:2.1rem 1.85rem;">
        <span class="sticker-tag sticker-lime">Welcome to Bookish Talents</span>
        <h2 style="margin-top:0.9rem; margin-bottom:0.75rem;">You're In!</h2>
        <p style="font-size:1rem; line-height:1.6; margin-bottom:1.5rem;">${BT_UI.escapeHtml(this.WELCOME_MESSAGE)}</p>
        <button type="button" id="creator-welcome-dismiss-btn" class="btn btn-pink" style="min-width:200px;">
          Update Profile &amp; Explore
        </button>
      </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => {
      modal.classList.remove("open");
      modal.remove();
      const nameInput = document.querySelector("#creator-edit-profile-form [name='creatorName']");
      if (nameInput) nameInput.focus();
    };

    const dismissBtn = document.getElementById("creator-welcome-dismiss-btn");
    if (dismissBtn) dismissBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  },

  ensureArtOriginField() {
    const form = document.getElementById("add-premade-form");
    if (!form || form.querySelector("[name='artOrigin']")) return;

    const group = document.createElement("div");
    group.className = "form-group";
    group.innerHTML = `
      <label>Artwork Type</label>
      <select name="artOrigin" class="form-control">
        <option value="Hand-illustrated">Hand-illustrated</option>
        <option value="Uses stock art">Uses stock art</option>
      </select>
    `;

    const genreField = form.querySelector("[name='genre']");
    const genreGroup = genreField ? genreField.closest(".form-group") : null;
    if (genreGroup && genreGroup.parentNode) {
      genreGroup.parentNode.insertBefore(group, genreGroup.nextSibling);
    } else {
      form.appendChild(group);
    }
  },

  activateSection(secId) {
    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((b) => b.classList.toggle("active", b.dataset.sec === secId));
    document.querySelectorAll(".dash-section").forEach((s) => s.classList.toggle("active", s.id === `sec-${secId}`));
  },

  getCreatorPlansConfig() {
    const cfg = window.BT_CONFIG || {};
    const basePlans = cfg.CREATOR_PLANS || {};
    const dynTiers = (this.data && this.data.settings && this.data.settings.tiers && this.data.settings.tiers.creator) || {};
    const dynSlots = (this.data && this.data.settings && this.data.settings.slots && this.data.settings.slots.creator) || {};

    const merged = {};
    ["Free", "Super", "Master"].forEach((tierKey) => {
      const base = basePlans[tierKey] || {
        tier: tierKey,
        label: `${tierKey} Creator`,
        monthlyPrice: 0,
        yearlyPrice: 0,
        maxActiveServices: 5,
        unlimitedPremades: true,
        canRequestVerification: tierKey !== "Free",
        monthlyBidAllowance: 10
      };
      const tOverride = dynTiers[tierKey] || {};
      const sOverride = dynSlots[tierKey] || {};
      merged[tierKey] = Object.assign({}, base, {
        monthlyPrice: tOverride.monthlyPrice !== undefined ? Number(tOverride.monthlyPrice) : base.monthlyPrice,
        yearlyPrice: tOverride.yearlyPrice !== undefined ? Number(tOverride.yearlyPrice) : base.yearlyPrice,
        maxActiveServices: sOverride.service !== undefined && sOverride.service !== "unlimited"
          ? Number(sOverride.service)
          : base.maxActiveServices,
        monthlyBidAllowance: sOverride.bidding !== undefined && sOverride.bidding !== "unlimited"
          ? Number(sOverride.bidding)
          : base.monthlyBidAllowance
      });
    });
    return merged;
  },

  getFeaturedPrice() {
    const cfg = window.BT_CONFIG || {};
    const dynPrice = this.data && this.data.settings && this.data.settings.featuredPrice;
    return Number(dynPrice ?? cfg.FEATURED_PRICE ?? 10);
  },

  getMembershipSummary() {
    const creator = (this.data && this.data.creator) || {};
    const mem = (this.data && this.data.membership) || {};
    const tier = mem.tier || creator.MembershipTier || "Free";
    const status = mem.status || creator.MembershipStatus || "Active";
    const billingCycle = mem.billingCycle || creator.BillingCycle || "Free";
    const expiresAt = mem.expiresAt || creator.MembershipExpiresAt || "";
    const plans = this.getCreatorPlansConfig();
    const planConfig = plans[tier] || plans.Free;
    return Object.assign({}, planConfig, mem, {
      tier,
      status,
      billingCycle,
      expiresAt,
      maxActiveServices: Number(mem.maxActiveServices || planConfig.maxActiveServices || 5)
    });
  },

  getServiceUsageSummary() {
    if (this.data && this.data.serviceUsage) return this.data.serviceUsage;
    const mem = this.getMembershipSummary();
    const services = (this.data && this.data.services) || [];
    const activeServices = services.filter((s) => {
      const approval = String(s.ApprovalStatus || "");
      const st = String(s.Status || "");
      return !["Archived", "Deleted"].includes(approval) && !["Archived", "Deleted", "Draft"].includes(st);
    }).length;
    const maxActiveServices = mem.maxActiveServices;
    return {
      tier: mem.tier,
      maxActiveServices,
      activeServices,
      remainingServices: Math.max(0, maxActiveServices - activeServices),
      exceededLimit: activeServices > maxActiveServices,
      unlimitedPremades: true
    };
  },

  async loadBidsData(session) {
    try {
      const board = await BT_API.request("getProjectsBoard", { status: "" });
      this.bidAllowance = board.allowance || null;
      const projects = Array.isArray(board.projects) ? board.projects : [];
      const collected = [];
      projects.forEach((proj) => {
        const bids = Array.isArray(proj.Bids) ? proj.Bids : [];
        bids.forEach((b) => {
          if (session && session.creatorId && b.CreatorID === session.creatorId) {
            collected.push(Object.assign({}, b, {
              ProjectTitle: proj.Title || "Bookish Project",
              ProjectCategory: proj.Category || "",
              ProjectStatus: proj.Status || "Open",
              AuthorName: proj.AuthorName || "Author"
            }));
          }
        });
      });
      collected.sort((a, b) => new Date(b.CreatedAt || 0) - new Date(a.CreatedAt || 0));
      this.myBids = collected;
    } catch (e) {
      this.myBids = [];
      this.bidAllowance = null;
    }
  },

  async refresh() {
    try {
      const session = BT_API.getSession();
      const [dash, cats] = await Promise.all([
        BT_API.request("getCreatorDashboard", {}),
        BT_API.request("getCategories", {})
      ]);
      this.data = dash;
      this.categories = cats.categories || [];
      await this.loadBidsData(session);
      if (window.BT_WISHLIST && document.getElementById("creator-wishlist-grid")) {
        await BT_WISHLIST.load("creator-wishlist-grid");
      }
      this.renderOverview();
      this.renderBids();
      this.renderPremades();
      this.renderServices();
      this.renderProfileForm();
      this.renderVerification();
      this.renderMembershipAndSlots();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  renderBids() {
    const allowanceEl = document.getElementById("creator-bids-allowance");
    const listEl = document.getElementById("creator-bids-list");
    if (!listEl) return;

    const mem = this.getMembershipSummary();
    const fallbackLimit = Number(mem.monthlyBidAllowance || 10);
    const allowance = this.bidAllowance || {
      tier: mem.tier,
      periodKey: "",
      used: this.myBids.length,
      limit: fallbackLimit,
      remaining: Math.max(0, fallbackLimit - this.myBids.length)
    };

    if (allowanceEl) {
      allowanceEl.style.display = "flex";
      allowanceEl.style.justifyContent = "space-between";
      allowanceEl.style.alignItems = "center";
      allowanceEl.style.flexWrap = "wrap";
      allowanceEl.style.gap = "0.75rem";
      allowanceEl.innerHTML = `
        <div>
          <span class="tier-badge tier-${BT_UI.escapeHtml(String(allowance.tier || "Free").toLowerCase())}">${BT_UI.escapeHtml(allowance.tier || "Free")} Creator</span>
          <strong style="margin-left:0.5rem;">Monthly Bid Allowance${allowance.periodKey ? ` (${BT_UI.escapeHtml(allowance.periodKey)})` : ""}:</strong>
          <span>${Number(allowance.used || 0)} of ${Number(allowance.limit ?? fallbackLimit)} used (${Number(allowance.remaining || 0)} remaining; resets monthly without rollover).</span>
        </div>
        <a href="projects.html" class="btn btn-sm btn-pink">Browse Projects &amp; Bid</a>
      `;
    }

    if (!this.myBids.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>No project bids submitted yet</h3>
          <p>Browse open Bookish Projects to leave bids/comments on author briefs.</p>
          <a href="projects.html" class="btn btn-sm btn-lime">Open Bookish Projects</a>
        </div>
      `;
      return;
    }

    listEl.innerHTML = this.myBids.map((bid) => `
      <article class="collage-card" style="margin-bottom:1rem;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem;">
          <div>
            <span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(bid.ProjectCategory || "Project")}</span>
            <span class="sticker-tag sticker-aqua" style="margin-left:0.35rem;">Project: ${BT_UI.escapeHtml(bid.ProjectStatus || "Open")}</span>
            <h3 style="margin:0.5rem 0 0.25rem;">${BT_UI.escapeHtml(bid.ProjectTitle || bid.ProjectID)}</h3>
            <div class="listing-card-meta" style="margin:0;">
              Author: <strong>${BT_UI.escapeHtml(bid.AuthorName || "Author")}</strong>
              &bull; Submitted ${BT_UI.formatDate(bid.CreatedAt)}
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <span class="sticker-tag sticker-lime">Bid: ${BT_UI.escapeHtml(bid.ProposedPrice || "—")}</span>
            <span class="sticker-tag sticker-white">Est: ${BT_UI.escapeHtml(bid.EstimatedDuration || "—")}</span>
            <a href="projects.html" class="btn btn-sm btn-lavender">View Thread</a>
          </div>
        </div>
        <p style="margin:0.75rem 0 0; font-size:0.92rem; white-space:pre-line;">${BT_UI.escapeHtml(bid.PitchComment || "")}</p>
      </article>
    `).join("");
  },

  renderOverview() {
    const d = this.data;
    const premades = d.premades || [];
    const services = d.services || [];
    const usage = this.getServiceUsageSummary();
    const mem = this.getMembershipSummary();

    document.getElementById("c-stat-total-premades").textContent = premades.length;
    document.getElementById("c-stat-avail-premades").textContent = premades.filter((p) => p.Availability === "Available").length;
    document.getElementById("c-stat-sold-premades").textContent = premades.filter((p) => p.Availability === "Sold").length;
    document.getElementById("c-stat-hold-premades").textContent = premades.filter((p) => p.Availability === "On Hold").length;
    document.getElementById("c-stat-total-services").textContent = services.length;
    document.getElementById("c-stat-pending-listings").textContent =
      premades.filter((p) => p.ApprovalStatus === "Pending").length +
      services.filter((s) => s.ApprovalStatus === "Pending").length;
    document.getElementById("c-stat-featured").textContent =
      premades.filter((p) => String(p.IsFeatured).toLowerCase() === "true").length +
      services.filter((s) => String(s.IsFeatured).toLowerCase() === "true").length;
    document.getElementById("c-stat-verification").textContent = d.creator.VerificationStatus || "Not Requested";

    const pct = usage.maxActiveServices > 0
      ? Math.min(100, Math.round((usage.activeServices / usage.maxActiveServices) * 100))
      : 100;
    const summaryEl = document.getElementById("slot-summary-text");
    if (summaryEl) {
      summaryEl.textContent =
        `${mem.label} (${mem.status}) — Active Services: ${usage.activeServices} / ${usage.maxActiveServices} (${usage.remainingServices} remaining) • Premades: Unlimited`;
    }
    const fillEl = document.getElementById("slot-progress-fill");
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      fillEl.className = "slot-progress-fill" + (usage.exceededLimit ? " is-full" : (usage.remainingServices === 0 ? " is-warning" : ""));
    }

    const fullMsg = document.getElementById("slot-limit-warning");
    const addPremadeBtn = document.getElementById("open-add-premade-btn");
    const addServiceBtn = document.getElementById("open-add-service-btn");
    const isServiceLimitReached = usage.activeServices >= usage.maxActiveServices;

    if (fullMsg) {
      fullMsg.style.display = isServiceLimitReached ? "block" : "none";
      if (isServiceLimitReached) {
        fullMsg.textContent = `You have reached your ${mem.tier} Creator limit of ${usage.maxActiveServices} active service listings. Archive an existing service or upgrade your membership to publish more services. Premade listings remain unlimited.`;
      }
    }
    if (addPremadeBtn) addPremadeBtn.disabled = false;
    if (addServiceBtn) addServiceBtn.disabled = isServiceLimitReached;
  },

  renderPremades() {
    const tbody = document.getElementById("creator-premades-tbody");
    const list = this.data.premades || [];
    const featPrice = this.getFeaturedPrice();
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6">No premades created yet. Premades are unlimited on all creator tiers.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((p) => `
      <tr>
        <td>
          <strong>${BT_UI.escapeHtml(p.Title)}</strong><br>
          <small>${BT_UI.escapeHtml(p.Category)}</small>
          ${p.ArtOrigin ? `<br><span class="sticker-tag sticker-aqua" style="margin-top:0.25rem;">${BT_UI.escapeHtml(p.ArtOrigin)}</span>` : ""}
        </td>
        <td>$${Number(p.Price || 0).toFixed(0)}</td>
        <td>
          <select class="form-control" style="padding:0.35rem; width:auto;" onchange="BT_CREATOR_DASH.changeAvailability('${BT_UI.escapeHtml(p.ID)}', this.value)">
            <option value="Available" ${p.Availability === 'Available' ? 'selected' : ''}>Available</option>
            <option value="On Hold" ${p.Availability === 'On Hold' ? 'selected' : ''}>On Hold</option>
            <option value="Sold" ${p.Availability === 'Sold' ? 'selected' : ''}>Sold</option>
          </select>
        </td>
        <td><span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(p.ApprovalStatus)}</span></td>
        <td>${String(p.IsFeatured).toLowerCase() === 'true' ? `Featured until ${BT_UI.formatDate(p.FeaturedUntil)}` : `<button type="button" class="btn btn-sm btn-lime" onclick="BT_CREATOR_DASH.openFeaturedModal('Premade','${BT_UI.escapeHtml(p.ID)}','${BT_UI.escapeHtml(p.Title)}')">Feature ($${featPrice})</button>`}</td>
        <td>
          <button type="button" class="btn btn-sm btn-white" onclick="BT_CREATOR_DASH.deletePremade('${BT_UI.escapeHtml(p.ID)}')">Archive</button>
        </td>
      </tr>
    `).join("");
  },

  renderServices() {
    const tbody = document.getElementById("creator-services-tbody");
    const list = this.data.services || [];
    const featPrice = this.getFeaturedPrice();
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6">No services created yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((s) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(s.Title)}</strong><br><small>${BT_UI.escapeHtml(s.Category)}</small></td>
        <td>${BT_UI.formatServicePrice(s)}</td>
        <td><span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(s.ApprovalStatus)}</span></td>
        <td>${String(s.IsFeatured).toLowerCase() === 'true' ? `Featured until ${BT_UI.formatDate(s.FeaturedUntil)}` : `<button type="button" class="btn btn-sm btn-lime" onclick="BT_CREATOR_DASH.openFeaturedModal('Service','${BT_UI.escapeHtml(s.ServiceID)}','${BT_UI.escapeHtml(s.Title)}')">Feature ($${featPrice})</button>`}</td>
        <td><button type="button" class="btn btn-sm btn-lavender" onclick="BT_CREATOR_DASH.openAddonModal('${BT_UI.escapeHtml(s.ServiceID)}','${BT_UI.escapeHtml(s.Title)}')">Add-Ons</button></td>
        <td><button type="button" class="btn btn-sm btn-white" onclick="BT_CREATOR_DASH.deleteService('${BT_UI.escapeHtml(s.ServiceID)}')">Archive</button></td>
      </tr>
    `).join("");
  },

  renderProfileForm() {
    const c = this.data.creator;
    const f = document.getElementById("creator-edit-profile-form");
    if (!f || !c) return;
    f.querySelector("[name='creatorName']").value = c.CreatorName || "";
    f.querySelector("[name='tagline']").value = c.Tagline || "";
    f.querySelector("[name='bio']").value = c.Bio || "";
    f.querySelector("[name='instagram']").value = c.Instagram || "";
    f.querySelector("[name='website']").value = c.Website || "";
    f.querySelector("[name='publicEmail']").value = c.PublicEmail || "";
    f.querySelector("[name='commissionStatus']").value = c.CommissionStatus || "Open";
  },

  renderVerification() {
    const c = this.data.creator;
    const mem = this.getMembershipSummary();
    document.getElementById("verif-current-status").textContent = c.VerificationStatus || "Not Requested";
    const form = document.getElementById("verification-request-form");
    const eligible = ["Super", "Master"].includes(mem.tier) && mem.status === "Active";

    let noticeEl = document.getElementById("verif-tier-notice");
    if (!noticeEl && form && form.parentNode) {
      noticeEl = document.createElement("div");
      noticeEl.id = "verif-tier-notice";
      noticeEl.className = "membership-banner";
      form.parentNode.insertBefore(noticeEl, form);
    }

    if (!eligible) {
      if (noticeEl) {
        noticeEl.style.display = "flex";
        noticeEl.innerHTML = `
          <div>
            <strong>Verification Eligibility:</strong> Profile verification is available to active <strong>Super Creator</strong> and <strong>Master Creator</strong> accounts. Upgrade your membership to apply for verification.
          </div>
          <button type="button" class="btn btn-sm btn-lime" onclick="BT_CREATOR_DASH.activateSection('slots')">View Membership Tiers</button>
        `;
      }
      if (form) form.style.display = "none";
      return;
    }

    if (noticeEl) noticeEl.style.display = "none";
    if (form) {
      if (c.VerificationStatus === "Verified" || c.VerificationStatus === "Pending Review") {
        form.style.display = "none";
      } else {
        form.style.display = "block";
      }
    }
  },

  renderMembershipAndSlots() {
    const mem = this.getMembershipSummary();
    const usage = this.getServiceUsageSummary();
    const pkgListEl = document.getElementById("slot-packages-cards");

    if (pkgListEl) {
      const plans = this.getCreatorPlansConfig();
      const order = ["Free", "Super", "Master"];
      pkgListEl.innerHTML = order.map((tierKey) => {
        const plan = plans[tierKey] || { tier: tierKey, label: `${tierKey} Creator`, monthlyPrice: 0, yearlyPrice: 0, maxActiveServices: 5 };
        const isCurrent = mem.tier === tierKey;
        const cardTone = tierKey === "Master" ? "lime" : (tierKey === "Super" ? "lavender" : "aqua");

        const actionHtml = tierKey === "Free"
          ? (isCurrent
              ? `<span class="sticker-tag sticker-white">Current Plan</span>`
              : `<button type="button" class="btn btn-white btn-sm" onclick="BT_CREATOR_DASH.cancelPaidMembership()">Switch to Free</button>`)
          : `
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-pink btn-sm" onclick="BT_CREATOR_DASH.requestMembershipUpgrade('${tierKey}', 'monthly')">
                $${plan.monthlyPrice}/mo
              </button>
              <button type="button" class="btn btn-lime btn-sm" onclick="BT_CREATOR_DASH.requestMembershipUpgrade('${tierKey}', 'yearly')">
                $${plan.yearlyPrice}/yr
              </button>
            </div>
          `;

        return `
          <div class="stat-card ${cardTone}">
            <div style="display:flex; justify-content:space-between; gap:0.4rem; flex-wrap:wrap;">
              <span class="sticker-tag">${BT_UI.escapeHtml(plan.label)}</span>
              ${isCurrent ? `<span class="status-pill status-active">${BT_UI.escapeHtml(mem.status)}</span>` : ""}
            </div>
            <h3 style="margin-top:0.75rem;">Up to ${plan.maxActiveServices} Active Services</h3>
            <p style="font-size:0.86rem; margin:0.5rem 0 1rem;">
              Unlimited premades &bull; ${plan.monthlyBidAllowance || 10} monthly bids &bull;
              ${plan.canRequestVerification ? "Verification eligible" : "Standard directory"}
            </p>
            ${actionHtml}
          </div>
        `;
      }).join("");
    }

    const reqTbody = document.getElementById("creator-slot-requests-tbody");
    if (reqTbody) {
      const expText = mem.expiresAt ? BT_UI.formatDate(mem.expiresAt) : "No expiration";
      reqTbody.innerHTML = `
        <tr>
          <td><strong>${BT_UI.escapeHtml(mem.label)}</strong> (${BT_UI.escapeHtml(mem.billingCycle)})</td>
          <td>Active Services: ${usage.activeServices} / ${usage.maxActiveServices} (Premades: Unlimited)</td>
          <td>${BT_UI.escapeHtml(mem.status)}</td>
          <td>${BT_UI.escapeHtml(mem.billingCycle)}</td>
          <td>${BT_UI.escapeHtml(expText)}</td>
        </tr>
      `;
    }

    const featTbody = document.getElementById("creator-featured-requests-tbody");
    if (featTbody) {
      const fReqs = this.data.featuredRequests || [];
      featTbody.innerHTML = fReqs.length ? fReqs.map((r) => `
        <tr>
          <td>${BT_UI.escapeHtml(r.ItemType)}: ${BT_UI.escapeHtml(r.ItemID)}</td>
          <td>$${r.Amount} ${r.Currency} (30 days)</td>
          <td>${BT_UI.escapeHtml(r.RequestStatus)}</td>
          <td>${BT_UI.escapeHtml(r.PaymentStatus)}</td>
          <td>${BT_UI.formatDate(r.ExpiresAt)}</td>
        </tr>
      `).join("") : `<tr><td colspan="5">No featured listing requests yet.</td></tr>`;
    }
  },

  async requestMembershipUpgrade(targetTier, billingCycle) {
    try {
      const res = await BT_API.request("requestMembershipUpgrade", { targetTier, billingCycle });
      BT_UI.toast(res.message || "Membership upgrade request received. Our team will send a PayPal invoice within 24 hours.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  async cancelPaidMembership() {
    if (!confirm("Cancel your paid Creator membership and revert to Free Creator ($0)? Existing listings are preserved.")) return;
    try {
      await BT_API.request("cancelPaidMembership", {});
      BT_UI.toast("Membership updated to Free Creator.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  bindForms() {
    const pCats = this.categories.filter((c) => c.CategoryType === "Premade" || c.CategoryType === "Both");
    const sCats = this.categories.filter((c) => c.CategoryType === "Service" || c.CategoryType === "Both");
    const pSel = document.getElementById("premade-category-select");
    const sSel = document.getElementById("service-category-select");
    if (pSel) pSel.innerHTML = pCats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");
    if (sSel) sSel.innerHTML = sCats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");

    const pricingSelect = document.getElementById("service-pricing-type");
    if (pricingSelect) {
      pricingSelect.addEventListener("change", () => {
        const val = pricingSelect.value;
        document.getElementById("pricing-starting-fields").style.display = val === "Starting From" ? "block" : "none";
        document.getElementById("pricing-fixed-fields").style.display = val === "Fixed Price" ? "block" : "none";
        document.getElementById("pricing-range-fields").style.display = val === "Price Range" ? "block" : "none";
      });
    }

    document.getElementById("add-premade-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const files = [...f.querySelector("[name='images']").files].slice(0, 5);
      const artOriginField = f.querySelector("[name='artOrigin']");
      try {
        const encodedImages = await Promise.all(files.map((file) => BT_UI.fileToBase64(file)));
        const payload = {
          title: f.querySelector("[name='title']").value.trim(),
          category: f.querySelector("[name='category']").value,
          genre: f.querySelector("[name='genre']").value.trim(),
          artOrigin: artOriginField ? artOriginField.value : "",
          description: f.querySelector("[name='description']").value.trim(),
          price: Number(f.querySelector("[name='price']").value),
          keywords: f.querySelector("[name='keywords']").value.trim(),
          availability: f.querySelector("[name='availability']").value
        };
        const created = await BT_API.request("addPremade", payload);
        if (encodedImages.length) {
          await BT_API.request("uploadPremadeImages", { premadeId: created.premadeId, images: encodedImages });
        }
        f.reset();
        document.getElementById("add-premade-modal").classList.remove("open");
        BT_UI.toast("Premade submitted for Admin approval!");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });

    document.getElementById("add-service-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const pricingType = f.querySelector("[name='pricingType']").value;
      const minP = Number(f.querySelector("[name='minimumPrice']").value || 0);
      const maxP = Number(f.querySelector("[name='maximumPrice']").value || 0);
      if (pricingType === "Price Range" && minP > maxP) {
        BT_UI.toast("Minimum price cannot be greater than maximum price.");
        return;
      }

      const files = [...f.querySelector("[name='images']").files].slice(0, 5);
      try {
        const encodedImages = await Promise.all(files.map((file) => BT_UI.fileToBase64(file)));
        const payload = {
          title: f.querySelector("[name='title']").value.trim(),
          category: f.querySelector("[name='category']").value,
          description: f.querySelector("[name='description']").value.trim(),
          whatsIncluded: f.querySelector("[name='whatsIncluded']").value.trim(),
          keywords: f.querySelector("[name='keywords']").value.trim(),
          pricingType,
          startingPrice: Number(f.querySelector("[name='startingPrice']").value || 0),
          fixedPrice: Number(f.querySelector("[name='fixedPrice']").value || 0),
          pricingUnit: f.querySelector("[name='pricingUnit']").value.trim(),
          minimumPrice: minP,
          maximumPrice: maxP,
          pricingDescription: f.querySelector("[name='pricingDescription']").value.trim()
        };
        const created = await BT_API.request("addService", payload);
        if (encodedImages.length) {
          await BT_API.request("uploadServiceImages", { serviceId: created.serviceId, images: encodedImages });
        }
        f.reset();
        document.getElementById("add-service-modal").classList.remove("open");
        BT_UI.toast("Service submitted for Admin approval!");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });

    document.getElementById("creator-edit-profile-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const file = f.querySelector("[name='profileImage']").files[0];
      try {
        await BT_API.request("updateCreatorProfile", {
          creatorName: f.querySelector("[name='creatorName']").value.trim(),
          tagline: f.querySelector("[name='tagline']").value.trim(),
          bio: f.querySelector("[name='bio']").value.trim(),
          instagram: this.normalizeProfileLink(f.querySelector("[name='instagram']").value),
          website: this.normalizeProfileLink(f.querySelector("[name='website']").value),
          publicEmail: f.querySelector("[name='publicEmail']").value.trim(),
          commissionStatus: f.querySelector("[name='commissionStatus']").value
        });
        if (file) {
          const imgObj = await BT_UI.fileToBase64(file);
          await BT_API.request("uploadCreatorProfileImage", { image: imgObj });
        }
        BT_UI.toast("Creator profile updated!");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });

    document.getElementById("verification-request-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await BT_API.request("submitVerificationRequest", {
          applicantDetails: f.querySelector("[name='applicantDetails']").value.trim(),
          portfolioUrl: this.normalizeProfileLink(f.querySelector("[name='portfolioUrl']").value),
          supportingLinks: this.normalizeProfileLink(f.querySelector("[name='supportingLinks']").value),
          explanation: f.querySelector("[name='explanation']").value.trim()
        });
        BT_UI.toast("Verification request submitted for Admin review.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });

    document.getElementById("creator-password-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const newPassword = e.target.querySelector("[name='newPassword']").value;
      if (newPassword.length < 8) {
        BT_UI.toast("New password must be at least 8 characters.");
        return;
      }
      try {
        await BT_API.request("changePassword", {
          currentPassword: e.target.querySelector("[name='currentPassword']").value,
          newPassword
        });
        e.target.reset();
        BT_UI.toast("Password updated.");
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async changeAvailability(premadeId, availability) {
    try {
      await BT_API.request("updatePremadeAvailability", { premadeId, availability });
      BT_UI.toast(`Availability updated to ${availability}.`);
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  async deletePremade(premadeId) {
    if (!confirm("Archive this premade?")) return;
    try {
      await BT_API.request("deletePremade", { premadeId });
      BT_UI.toast("Premade archived.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  async deleteService(serviceId) {
    if (!confirm("Archive this service? This frees an active service listing slot.")) return;
    try {
      await BT_API.request("deleteService", { serviceId });
      BT_UI.toast("Service archived and active service slot freed.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  openFeaturedModal(itemType, itemId, title) {
    const modal = document.getElementById("featured-request-modal");
    document.getElementById("featured-modal-title").textContent = `Feature "${title}"`;
    modal.classList.add("open");
    const confirmBtn = document.getElementById("confirm-featured-request-btn");
    confirmBtn.onclick = async () => {
      try {
        await BT_API.request("requestFeaturedListing", { itemType, itemId });
        modal.classList.remove("open");
        BT_UI.toast("Your request has been received. Our team will send a PayPal invoice to your registered email within 24 hours. Your benefit will be activated within 24 hours after payment confirmation.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    };
  },

  openAddonModal(serviceId, title) {
    const modal = document.getElementById("service-addon-modal");
    document.getElementById("addon-modal-title").textContent = `Add-Ons for ${title}`;
    modal.classList.add("open");
    const form = document.getElementById("add-service-addon-form");
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await BT_API.request("addServiceAddon", {
          serviceId,
          addonName: form.querySelector("[name='addonName']").value.trim(),
          description: form.querySelector("[name='description']").value.trim(),
          price: Number(form.querySelector("[name='price']").value),
          displayOrder: Number(form.querySelector("[name='displayOrder']").value || 1)
        });
        form.reset();
        modal.classList.remove("open");
        BT_UI.toast("Service add-on saved.");
      } catch (err) {
        BT_UI.toast(err.message);
      }
    };
  }
};

document.addEventListener("DOMContentLoaded", () => BT_CREATOR_DASH.init());
