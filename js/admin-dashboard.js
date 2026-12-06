/**
 * Bookish Talents — Admin Dashboard (admin-dashboard.html)
 */
async function withButtonLoading(btn, loadingText, fn) {
  if (!btn) return await fn();
  const prevHtml = btn.innerHTML;
  const prevDisabled = btn.disabled;
  btn.disabled = true;
  btn.classList.add("is-loading");
  btn.setAttribute("aria-busy", "true");
  if (loadingText) btn.textContent = loadingText;
  try {
    return await fn();
  } finally {
    btn.disabled = prevDisabled;
    btn.classList.remove("is-loading");
    btn.removeAttribute("aria-busy");
    btn.innerHTML = prevHtml;
  }
}

const BT_ADMIN = {
  state: null,
  activeAppTab: "Pending",
  filtersOpen: false,
  creatorFiltersOpen: false,
  expandedCreatorIds: new Set(),
  pendingStatusAction: null, // { creatorId, nextStatus }
  pendingEmailCreatorId: null,
  creatorFilters: {
    query: "",
    tier: "",
    status: "",
    category: "",
    dateFrom: "",
    dateTo: ""
  },
  appFilters: {
    query: "",
    dateFrom: "",
    dateTo: "",
    sortOrder: "newest"
  },

  getDefaultPlatformSettings() {
    const cfg = window.BT_CONFIG || {};
    const cPlans = cfg.CREATOR_PLANS || {};
    const aPlans = cfg.AUTHOR_PLANS || {};

    return {
      creatorApplicationsOpen: true,
      authorApplicationsOpen: true,
      slots: {
        creator: {
          Free: {
            premade: "unlimited",
            service: (cPlans.Free && cPlans.Free.maxActiveServices) ?? 5,
            bidding: (cPlans.Free && cPlans.Free.monthlyBidAllowance) ?? 10
          },
          Super: {
            premade: "unlimited",
            service: (cPlans.Super && cPlans.Super.maxActiveServices) ?? 10,
            bidding: (cPlans.Super && cPlans.Super.monthlyBidAllowance) ?? 30
          },
          Master: {
            premade: "unlimited",
            service: (cPlans.Master && cPlans.Master.maxActiveServices) ?? 30,
            bidding: (cPlans.Master && cPlans.Master.monthlyBidAllowance) ?? 50
          }
        },
        author: {
          Free: {
            project: (aPlans.Free && aPlans.Free.monthlyProjectAllowance) ?? 3
          },
          Pro: {
            project: (aPlans.Pro && aPlans.Pro.monthlyProjectAllowance) ?? 10
          }
        }
      },
      tiers: {
        creator: {
          Free: {
            monthlyPrice: (cPlans.Free && cPlans.Free.monthlyPrice) ?? 0,
            yearlyPrice: (cPlans.Free && cPlans.Free.yearlyPrice) ?? 0,
            features: ["Unlimited premades", "Up to 5 active services", "10 project bids/month"]
          },
          Super: {
            monthlyPrice: (cPlans.Super && cPlans.Super.monthlyPrice) ?? 6,
            yearlyPrice: (cPlans.Super && cPlans.Super.yearlyPrice) ?? 60,
            features: ["Unlimited premades", "Up to 10 active services", "Eligible for profile verification", "30 project bids/month"]
          },
          Master: {
            monthlyPrice: (cPlans.Master && cPlans.Master.monthlyPrice) ?? 12,
            yearlyPrice: (cPlans.Master && cPlans.Master.yearlyPrice) ?? 120,
            features: ["Priority directory placement", "Up to 30 active services", "External links visible to Free Authors", "50 project bids/month"]
          }
        },
        author: {
          Free: {
            monthlyPrice: (aPlans.Free && aPlans.Free.monthlyPrice) ?? 0,
            yearlyPrice: (aPlans.Free && aPlans.Free.yearlyPrice) ?? 0,
            features: ["Browse premades & services", "Direct messaging with creators", "Up to 3 projects/month"]
          },
          Pro: {
            monthlyPrice: (aPlans.Pro && aPlans.Pro.monthlyPrice) ?? 10,
            yearlyPrice: (aPlans.Pro && aPlans.Pro.yearlyPrice) ?? 99,
            features: ["Full creator directory & external links", "Up to 10 projects/month", "Priority discovery tools"]
          }
        }
      }
    };
  },

  activateSection(secId) {
    if (!secId) return;
    const targetSec = document.getElementById(`sec-${secId}`);
    if (!targetSec) return;

    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((b) => {
      b.classList.toggle("active", b.dataset.sec === secId);
    });
    document.querySelectorAll(".dash-section").forEach((s) => {
      s.classList.toggle("active", s.id === `sec-${secId}`);
    });
  },

  async init() {
    const session = BT_API.getSession();
    if (!session || session.role !== "Admin") {
      window.location.href = "admin-login.html";
      return;
    }

    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activateSection(btn.dataset.sec);
      });
    });

    if (window.location.hash) {
      const hashSec = window.location.hash.replace(/^#/, "").replace(/^sec-/, "");
      if (document.getElementById(`sec-${hashSec}`)) {
        this.activateSection(hashSec);
      }
    }

    window.addEventListener("hashchange", () => {
      const hashSec = window.location.hash.replace(/^#/, "").replace(/^sec-/, "");
      if (document.getElementById(`sec-${hashSec}`)) {
        this.activateSection(hashSec);
      }
    });

    const logoutBtn = document.getElementById("admin-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        await withButtonLoading(btn, "Logging out...", async () => {
          try { await BT_API.request("logout", {}); } catch (err) {}
          BT_API.clearSession();
          window.location.href = "admin-login.html";
        });
      });
    }

    const catForm = document.getElementById("admin-add-category-form");
    if (catForm) {
      catForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = catForm.querySelector("button[type='submit']");
        const orderEl = catForm.querySelector("[name='displayOrder']");
        const existingCats = (this.state && this.state.categories) || [];
        const nextOrder = existingCats.reduce((max, c) => Math.max(max, Number(c.DisplayOrder || 0)), 0) + 1;
        const orderVal = orderEl && orderEl.value !== "" ? Number(orderEl.value) : nextOrder;

        await withButtonLoading(submitBtn, "Adding...", async () => {
          try {
            await BT_API.request("manageCategories", {
              subAction: "add",
              categoryName: catForm.querySelector("[name='categoryName']").value.trim(),
              categoryType: catForm.querySelector("[name='categoryType']").value,
              description: catForm.querySelector("[name='description']").value.trim(),
              displayOrder: orderVal
            });
            catForm.reset();
            BT_UI.toast("Category added.");
            await this.refresh();
          } catch (err) {
            BT_UI.toast(err.message);
          }
        });
      });
    }

    this.bindSettingsControls();
    this.bindApplicationModal();
    this.bindApplicationFilterControls();
    await this.refresh();
  },

  normalizeSlotValue(val, fallback = "unlimited") {
    if (val === undefined || val === null || String(val).trim() === "") {
      return fallback;
    }
    const str = String(val).trim();
    if (/^unlimited$/i.test(str) || str === "-1") {
      return "unlimited";
    }
    const num = Number(str);
    if (!Number.isNaN(num) && num >= 0) {
      return num;
    }
    return fallback;
  },

  populateSettingsForm(settingsData) {
    const defs = this.getDefaultPlatformSettings();
    const s = settingsData || defs;
    const slots = s.slots || defs.slots;
    const cSlots = (slots && slots.creator) || defs.slots.creator;
    const aSlots = (slots && slots.author) || defs.slots.author;

    const tiers = s.tiers || defs.tiers;
    const cTiers = (tiers && tiers.creator) || defs.tiers.creator;
    const aTiers = (tiers && tiers.author) || defs.tiers.author;

    const creatorAppsSelect = document.getElementById("setting-creator-apps-status");
    const authorAppsSelect = document.getElementById("setting-author-apps-status");
    if (creatorAppsSelect) {
      creatorAppsSelect.value = s.creatorApplicationsOpen === false || String(s.creatorApplicationsOpen) === "false" ? "false" : "true";
    }
    if (authorAppsSelect) {
      authorAppsSelect.value = s.authorApplicationsOpen === false || String(s.authorApplicationsOpen) === "false" ? "false" : "true";
    }

    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v ?? "";
    };

    setVal("slot-premade-creator-free", this.normalizeSlotValue(cSlots.Free && cSlots.Free.premade, "unlimited"));
    setVal("slot-premade-creator-super", this.normalizeSlotValue(cSlots.Super && cSlots.Super.premade, "unlimited"));
    setVal("slot-premade-creator-master", this.normalizeSlotValue(cSlots.Master && cSlots.Master.premade, "unlimited"));

    setVal("slot-service-creator-free", (cSlots.Free && cSlots.Free.service) ?? 5);
    setVal("slot-service-creator-super", (cSlots.Super && cSlots.Super.service) ?? 10);
    setVal("slot-service-creator-master", (cSlots.Master && cSlots.Master.service) ?? 30);

    setVal("slot-bid-creator-free", (cSlots.Free && cSlots.Free.bidding) ?? 10);
    setVal("slot-bid-creator-super", (cSlots.Super && cSlots.Super.bidding) ?? 30);
    setVal("slot-bid-creator-master", (cSlots.Master && cSlots.Master.bidding) ?? 50);

    setVal("slot-project-author-free", (aSlots.Free && (aSlots.Free.project ?? aSlots.Free.projects)) ?? 3);
    setVal("slot-project-author-pro", (aSlots.Pro && (aSlots.Pro.project ?? aSlots.Pro.projects)) ?? 10);

    const setTier = (prefix, tierObj, defTier) => {
      const t = Object.assign({}, defTier, tierObj || {});
      setVal(`price-${prefix}-m`, t.monthlyPrice ?? 0);
      setVal(`price-${prefix}-y`, t.yearlyPrice ?? 0);
      const featText = Array.isArray(t.features) ? t.features.join("\n") : String(t.features || "");
      setVal(`features-${prefix}`, featText);
    };

    setTier("creator-free", cTiers.Free, defs.tiers.creator.Free);
    setTier("creator-super", cTiers.Super, defs.tiers.creator.Super);
    setTier("creator-master", cTiers.Master, defs.tiers.creator.Master);
    setTier("author-free", aTiers.Free, defs.tiers.author.Free);
    setTier("author-pro", aTiers.Pro, defs.tiers.author.Pro);
  },

  collectSettingsFromForm() {
    const getVal = (id, fallback = "") => {
      const el = document.getElementById(id);
      return el ? el.value : fallback;
    };
    const getNum = (id, fallback = 0) => {
      const n = Number(getVal(id, fallback));
      return Number.isNaN(n) ? fallback : n;
    };
    const getFeatures = (id, fallbackArr) => {
      const raw = String(getVal(id, ""));
      const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      return lines.length ? lines : fallbackArr;
    };

    const defs = this.getDefaultPlatformSettings();

    return {
      creatorApplicationsOpen: getVal("setting-creator-apps-status", "true") === "true",
      authorApplicationsOpen: getVal("setting-author-apps-status", "true") === "true",
      slots: {
        creator: {
          Free: {
            premade: this.normalizeSlotValue(getVal("slot-premade-creator-free", "unlimited"), "unlimited"),
            service: this.normalizeSlotValue(getVal("slot-service-creator-free", "5"), 5),
            bidding: this.normalizeSlotValue(getVal("slot-bid-creator-free", "10"), 10)
          },
          Super: {
            premade: this.normalizeSlotValue(getVal("slot-premade-creator-super", "unlimited"), "unlimited"),
            service: this.normalizeSlotValue(getVal("slot-service-creator-super", "10"), 10),
            bidding: this.normalizeSlotValue(getVal("slot-bid-creator-super", "30"), 30)
          },
          Master: {
            premade: this.normalizeSlotValue(getVal("slot-premade-creator-master", "unlimited"), "unlimited"),
            service: this.normalizeSlotValue(getVal("slot-service-creator-master", "30"), 30),
            bidding: this.normalizeSlotValue(getVal("slot-bid-creator-master", "50"), 50)
          }
        },
        author: {
          Free: {
            project: this.normalizeSlotValue(getVal("slot-project-author-free", "3"), 3)
          },
          Pro: {
            project: this.normalizeSlotValue(getVal("slot-project-author-pro", "10"), 10)
          }
        }
      },
      tiers: {
        creator: {
          Free: {
            monthlyPrice: getNum("price-creator-free-m", 0),
            yearlyPrice: getNum("price-creator-free-y", 0),
            features: getFeatures("features-creator-free", defs.tiers.creator.Free.features)
          },
          Super: {
            monthlyPrice: getNum("price-creator-super-m", 6),
            yearlyPrice: getNum("price-creator-super-y", 60),
            features: getFeatures("features-creator-super", defs.tiers.creator.Super.features)
          },
          Master: {
            monthlyPrice: getNum("price-creator-master-m", 12),
            yearlyPrice: getNum("price-creator-master-y", 120),
            features: getFeatures("features-creator-master", defs.tiers.creator.Master.features)
          }
        },
        author: {
          Free: {
            monthlyPrice: getNum("price-author-free-m", 0),
            yearlyPrice: getNum("price-author-free-y", 0),
            features: getFeatures("features-author-free", defs.tiers.author.Free.features)
          },
          Pro: {
            monthlyPrice: getNum("price-author-pro-m", 10),
            yearlyPrice: getNum("price-author-pro-y", 99),
            features: getFeatures("features-author-pro", defs.tiers.author.Pro.features)
          }
        }
      }
    };
  },

  bindSettingsControls() {
    const settingsForm = document.getElementById("admin-platform-settings-form");
    const resetDefaultsBtn = document.getElementById("reset-admin-settings-defaults-btn");
    const passwordForm = document.getElementById("admin-password-form");

    if (resetDefaultsBtn) {
      resetDefaultsBtn.addEventListener("click", () => {
        this.populateSettingsForm(this.getDefaultPlatformSettings());
        BT_UI.toast("Default values loaded into form. Click Save Admin Settings to apply.");
      });
    }

    if (settingsForm) {
      settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("save-admin-settings-btn");
        const payload = this.collectSettingsFromForm();

        await withButtonLoading(btn, "Saving...", async () => {
          try {
            await BT_API.request("updateAdminSettings", { settings: payload });
            if (this.state) {
              this.state.settings = payload;
            }
            if (window.BT_UI && typeof window.BT_UI.applyPlatformSettings === "function") {
              window.BT_UI.applyPlatformSettings(payload);
            }
            BT_UI.toast("Admin settings saved.");
            await this.refresh();
          } catch (err) {
            BT_UI.toast(err.message);
          }
        });
      });
    }

    if (passwordForm) {
      passwordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("admin-password-submit-btn");
        const currentPassword = passwordForm.querySelector("[name='currentPassword']").value;
        const newPassword = passwordForm.querySelector("[name='newPassword']").value;

        await withButtonLoading(btn, "Updating...", async () => {
          try {
            await BT_API.request("changePassword", { currentPassword, newPassword });
            passwordForm.reset();
            BT_UI.toast("Admin password updated.");
          } catch (err) {
            BT_UI.toast(err.message);
          }
        });
      });
    }
  },

  hasActiveAppFilters() {
    const f = this.appFilters;
    return Boolean(f.query || f.dateFrom || f.dateTo || f.sortOrder !== "newest");
  },

  syncFilterPanelState() {
    const panel = document.getElementById("apps-filter-panel");
    const btn = document.getElementById("apps-toggle-filters-btn");
    if (panel) {
      panel.style.display = this.filtersOpen ? "block" : "none";
    }
    if (btn) {
      btn.setAttribute("aria-expanded", String(this.filtersOpen));
      const activeBadge = this.hasActiveAppFilters() ? " *" : "";
      btn.innerHTML = this.filtersOpen
        ? `Hide Filters${activeBadge} &#9652;`
        : `Filters${activeBadge} &#9662;`;
    }
  },

  bindApplicationFilterControls() {
    const toggleBtn = document.getElementById("apps-toggle-filters-btn");
    const searchEl = document.getElementById("apps-search-input");
    const fromEl = document.getElementById("apps-date-from");
    const toEl = document.getElementById("apps-date-to");
    const sortEl = document.getElementById("apps-sort-order");
    const resetBtn = document.getElementById("apps-reset-filters-btn");

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        this.filtersOpen = !this.filtersOpen;
        this.syncFilterPanelState();
      });
    }

    if (searchEl) {
      searchEl.addEventListener("input", () => {
        this.appFilters.query = searchEl.value.trim().toLowerCase();
        this.syncFilterPanelState();
        this.renderApplications();
      });
    }

    if (fromEl) {
      fromEl.addEventListener("change", () => {
        this.appFilters.dateFrom = fromEl.value;
        this.syncFilterPanelState();
        this.renderApplications();
      });
    }

    if (toEl) {
      toEl.addEventListener("change", () => {
        this.appFilters.dateTo = toEl.value;
        this.syncFilterPanelState();
        this.renderApplications();
      });
    }

    if (sortEl) {
      sortEl.addEventListener("change", () => {
        this.appFilters.sortOrder = sortEl.value === "oldest" ? "oldest" : "newest";
        this.syncFilterPanelState();
        this.renderApplications();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.appFilters = {
          query: "",
          dateFrom: "",
          dateTo: "",
          sortOrder: "newest"
        };
        if (searchEl) searchEl.value = "";
        if (fromEl) fromEl.value = "";
        if (toEl) toEl.value = "";
        if (sortEl) sortEl.value = "newest";
        this.syncFilterPanelState();
        this.renderApplications();
      });
    }

    this.syncFilterPanelState();
  },

  parseSubmittedDate(app) {
    const raw = app && app.SubmittedAt ? new Date(app.SubmittedAt) : null;
    if (!raw || Number.isNaN(raw.getTime())) return null;
    return raw;
  },

  syncApplicationDateBounds() {
    const fromEl = document.getElementById("apps-date-from");
    const toEl = document.getElementById("apps-date-to");
    if (!fromEl || !toEl) return;

    const allApps = (this.state && this.state.applications) || [];
    const dates = allApps
      .map((a) => this.parseSubmittedDate(a))
      .filter(Boolean)
      .sort((a, b) => a.getTime() - b.getTime());

    if (!dates.length) {
      fromEl.removeAttribute("min");
      fromEl.removeAttribute("max");
      toEl.removeAttribute("min");
      toEl.removeAttribute("max");
      return;
    }

    const minYear = dates[0].getFullYear();
    const maxYear = dates[dates.length - 1].getFullYear();
    const minBound = `${minYear}-01-01`;
    const maxBound = `${maxYear}-12-31`;

    fromEl.min = minBound;
    fromEl.max = maxBound;
    toEl.min = minBound;
    toEl.max = maxBound;
  },

  matchesApplicationFilters(app) {
    const f = this.appFilters;

    if (f.query) {
      const hay = [
        app.ApplicationID,
        app.ApplicantName,
        app.Email,
        app.UsernamePreference,
        app.ServiceCategories,
        app.PortfolioURL,
        app.Instagram,
        app.Introduction,
        app.ServicesOffered
      ]
        .map((x) => String(x || ""))
        .join(" ")
        .toLowerCase();
      if (!hay.includes(f.query)) return false;
    }

    const submitted = this.parseSubmittedDate(app);
    if (f.dateFrom) {
      if (!submitted) return false;
      const start = new Date(`${f.dateFrom}T00:00:00`);
      if (submitted < start) return false;
    }

    if (f.dateTo) {
      if (!submitted) return false;
      const end = new Date(`${f.dateTo}T23:59:59.999`);
      if (submitted > end) return false;
    }

    return true;
  },

  sortApplicationsByDate(list) {
    const dir = this.appFilters.sortOrder === "oldest" ? 1 : -1;
    return list.slice().sort((a, b) => {
      const da = this.parseSubmittedDate(a);
      const db = this.parseSubmittedDate(b);
      const ta = da ? da.getTime() : 0;
      const tb = db ? db.getTime() : 0;
      return (ta - tb) * dir;
    });
  },

  bindApplicationModal() {
    const modal = document.getElementById("app-detail-modal");
    const closeBtn = document.getElementById("close-app-modal-btn");
    if (!modal) return;

    const closeModal = () => modal.classList.remove("open");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  },

  async requestApplicantDetails(applicationId, btn = null) {
    const notes = prompt(
      "Enter the message, additional details, or proof you are requesting from this applicant:"
    );
    if (notes === null) return;
    const trimmedNotes = notes.trim();
    if (!trimmedNotes) {
      BT_UI.toast("Please enter a message before sending.");
      return;
    }

    await withButtonLoading(btn, "Sending...", async () => {
      try {
        await BT_API.request("requestApplicationChanges", {
          applicationId,
          notes: trimmedNotes,
          adminNotes: trimmedNotes
        });
        BT_UI.toast("Reply email sent to applicant.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  openApplicationModal(applicationId) {
    const modal = document.getElementById("app-detail-modal");
    if (!modal) return;

    const apps = (this.state && this.state.applications) || [];
    const app = apps.find((a) => String(a.ApplicationID) === String(applicationId));
    if (!app) {
      BT_UI.toast("Application not found.");
      return;
    }

    const status = String(app.ApplicationStatus || "Pending");
    const statusEl = document.getElementById("app-modal-status");
    const titleEl = document.getElementById("app-modal-title");
    const bodyEl = document.getElementById("app-modal-body");
    const actionsEl = document.getElementById("app-modal-actions");

    statusEl.textContent = status;
    statusEl.className = "sticker-tag " + (
      status === "Approved" ? "sticker-lime" : (status === "Rejected" ? "sticker-pink" : "sticker-lavender")
    );
    titleEl.textContent = `${app.ApplicantName || "Applicant"} (@${app.UsernamePreference || ""})`;

    const rawPortfolio = String(app.PortfolioURL || "").trim();
    const portfolioHref = rawPortfolio
      ? BT_UI.safeUrl(/^https?:\/\//i.test(rawPortfolio) ? rawPortfolio : `https://${rawPortfolio}`, "")
      : "";

    const renderField = (label, valueHtml) => `
      <div style="background:rgba(41,41,41,0.04); border:1.5px solid rgba(41,41,41,0.14); border-radius:12px; padding:0.7rem 0.9rem;">
        <div style="font-size:0.76rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--color-charcoal-soft);">${BT_UI.escapeHtml(label)}</div>
        <div style="margin-top:0.25rem; white-space:pre-wrap; word-break:break-word;">${valueHtml}</div>
      </div>
    `;

    bodyEl.innerHTML = [
      renderField("Application ID", BT_UI.escapeHtml(app.ApplicationID || "—")),
      renderField("Applicant / Studio Name", BT_UI.escapeHtml(app.ApplicantName || "—")),
      renderField("Email Address", BT_UI.escapeHtml(app.Email || "—")),
      renderField("Preferred Username", `@${BT_UI.escapeHtml(app.UsernamePreference || "—")}`),
      renderField("Service Categories", BT_UI.escapeHtml(app.ServiceCategories || "None selected")),
      renderField(
        "Portfolio / Website URL",
        portfolioHref
          ? `<a href="${BT_UI.escapeHtml(portfolioHref)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">${BT_UI.escapeHtml(rawPortfolio)}</a>`
          : "Not provided"
      ),
      renderField("Instagram", BT_UI.escapeHtml(app.Instagram || "Not provided")),
      renderField("Short Introduction", BT_UI.escapeHtml(app.Introduction || "Not provided")),
      renderField("Services & Premades Offered", BT_UI.escapeHtml(app.ServicesOffered || "Not provided")),
      renderField("Additional Information", BT_UI.escapeHtml(app.AdditionalInformation || "None")),
      renderField("Submitted At", app.SubmittedAt ? BT_UI.formatDate(app.SubmittedAt) : "—"),
      app.ReviewedAt ? renderField("Reviewed At", BT_UI.formatDate(app.ReviewedAt)) : "",
      app.AdminNotes ? renderField("Admin Notes", BT_UI.escapeHtml(app.AdminNotes)) : ""
    ].filter(Boolean).join("");

    const actionButtons = [];
    if (status !== "Approved") {
      actionButtons.push(`<button type="button" class="btn btn-sm btn-lime" id="modal-app-approve">Approve</button>`);
    }
    if (status !== "Rejected") {
      actionButtons.push(`<button type="button" class="btn btn-sm btn-pink" id="modal-app-reject">Reject</button>`);
    }
    actionButtons.push(`<button type="button" class="btn btn-sm btn-white" id="modal-app-reply">Reply / Request Info</button>`);
    actionsEl.innerHTML = actionButtons.join("");

    const closeModal = () => modal.classList.remove("open");
    const approveBtn = document.getElementById("modal-app-approve");
    if (approveBtn) {
      approveBtn.onclick = async () => {
        await withButtonLoading(approveBtn, "Approving...", async () => {
          await this.appAction("approveApplication", app.ApplicationID);
          closeModal();
        });
      };
    }
    const rejectBtn = document.getElementById("modal-app-reject");
    if (rejectBtn) {
      rejectBtn.onclick = async () => {
        await withButtonLoading(rejectBtn, "Rejecting...", async () => {
          await this.appAction("rejectApplication", app.ApplicationID);
          closeModal();
        });
      };
    }
    const replyBtn = document.getElementById("modal-app-reply");
    if (replyBtn) {
      replyBtn.onclick = async () => {
        await withButtonLoading(replyBtn, "Sending...", async () => {
          await this.requestApplicantDetails(app.ApplicationID);
          closeModal();
        });
      };
    }

    modal.classList.add("open");
  },

  setApplicationTab(tabName) {
    this.activeAppTab = tabName;
    this.renderApplications();
  },

  async refresh() {
    try {
      const data = await BT_API.request("getAdminDashboard", {});
      this.state = data;
      const resolvedSettings = (data && (data.settings || data.platformSettings)) || this.getDefaultPlatformSettings();
      this.populateSettingsForm(resolvedSettings);
      if (window.BT_UI && typeof window.BT_UI.applyPlatformSettings === "function") {
        window.BT_UI.applyPlatformSettings(resolvedSettings);
      }
      this.syncApplicationDateBounds();
      this.syncFilterPanelState();
      this.renderOverview();
      this.renderApplications();
      this.renderCreators();
      this.renderMembershipRequests();
      this.renderVerifications();
      this.renderPremades();
      this.renderServices();
      this.renderProjects();
      this.renderFeaturedRequests();
      this.renderSlotRequests();
      this.renderAuthors();
      this.renderMessages();
      this.renderCategories();
      this.renderFeed();
      this.renderLog();
    } catch (err) {
      BT_UI.toast(err.message);
      this.populateSettingsForm(this.getDefaultPlatformSettings());
      this.renderMembershipRequests();
      this.renderProjects();
    }
  },

  renderOverview() {
    const s = (this.state && this.state.stats) || {};
    const map = {
      "a-total-creators": s.totalCreators,
      "a-active-creators": s.activeCreators,
      "a-inactive-creators": s.inactiveCreators,
      "a-pending-apps": s.pendingApplications,
      "a-total-authors": s.totalAuthors,
      "a-total-premades": s.totalPremades,
      "a-total-services": s.totalServices,
      "a-total-projects": s.totalProjects,
      "a-pending-listings": s.pendingApprovals,
      "a-avail-premades": s.availablePremades,
      "a-sold-premades": s.soldPremades,
      "a-hold-premades": s.onHoldPremades,
      "a-pending-verif": s.pendingVerifications,
      "a-pending-featured": s.pendingFeaturedRequests,
      "a-pending-slots": s.pendingSlotRequests,
      "a-reported-msgs": s.reportedMessages
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val ?? 0;
    });
  },

  renderApplications() {
    const tbody = document.getElementById("admin-apps-tbody");
    if (!tbody) return;

    this.syncApplicationDateBounds();
    this.syncFilterPanelState();

    const allApps = (this.state && this.state.applications) || [];
    const pendingApps = allApps.filter((a) => ["Pending", "More Info Requested"].includes(String(a.ApplicationStatus || "Pending")));
    const approvedApps = allApps.filter((a) => ["Approved", "Verified"].includes(String(a.ApplicationStatus)));
    const rejectedApps = allApps.filter((a) => String(a.ApplicationStatus) === "Rejected");

    const tabBar = document.getElementById("admin-apps-tabs");
    if (tabBar) {
      const tabs = [
        { key: "Pending", label: `Pending Approval (${pendingApps.length})` },
        { key: "Approved", label: `Approved (${approvedApps.length})` },
        { key: "Rejected", label: `Rejected (${rejectedApps.length})` }
      ];
      tabBar.innerHTML = tabs
        .map((t) => {
          const activeClass = this.activeAppTab === t.key ? "btn btn-sm btn-lime" : "btn btn-sm btn-white";
          return `<button type="button" class="${activeClass}" onclick="BT_ADMIN.setApplicationTab('${t.key}')">${BT_UI.escapeHtml(t.label)}</button>`;
        })
        .join("");
    }

    let list = pendingApps;
    if (this.activeAppTab === "Approved") list = approvedApps;
    else if (this.activeAppTab === "Rejected") list = rejectedApps;

    const filtered = this.sortApplicationsByDate(
      list.filter((a) => this.matchesApplicationFilters(a))
    );

    tbody.innerHTML = filtered.length ? filtered.map((a) => {
      const safeId = BT_UI.escapeHtml(a.ApplicationID);
      const status = String(a.ApplicationStatus || "Pending");
      const badgeClass = status === "Approved" ? "sticker-lime" : (status === "Rejected" ? "sticker-pink" : "sticker-lavender");
      const dateLabel = a.SubmittedAt ? BT_UI.formatDate(a.SubmittedAt) : "";

      const btns = [
        `<button type="button" class="btn btn-sm btn-aqua" onclick="event.stopPropagation(); BT_ADMIN.openApplicationModal('${safeId}')">View Details</button>`
      ];
      if (status !== "Approved") {
        btns.push(`<button type="button" class="btn btn-sm btn-lime" onclick="event.stopPropagation(); BT_ADMIN.appAction('approveApplication','${safeId}', this)">Approve</button>`);
      }
      if (status !== "Rejected") {
        btns.push(`<button type="button" class="btn btn-sm btn-pink" onclick="event.stopPropagation(); BT_ADMIN.appAction('rejectApplication','${safeId}', this)">Reject</button>`);
      }
      btns.push(`<button type="button" class="btn btn-sm btn-white" onclick="event.stopPropagation(); BT_ADMIN.requestApplicantDetails('${safeId}', this)">Reply / Request Info</button>`);

      return `
        <tr style="cursor:pointer;" onclick="BT_ADMIN.openApplicationModal('${safeId}')" title="Click to view full application details">
          <td>
            <strong>${BT_UI.escapeHtml(a.ApplicantName)}</strong><br>
            <small>${BT_UI.escapeHtml(a.Email)} (@${BT_UI.escapeHtml(a.UsernamePreference)})</small>
            ${dateLabel ? `<br><small style="opacity:0.75;">Submitted: ${BT_UI.escapeHtml(dateLabel)}</small>` : ""}
          </td>
          <td>${BT_UI.escapeHtml(a.ServiceCategories)}<br><small>${BT_UI.escapeHtml(a.PortfolioURL)}</small></td>
          <td><span class="sticker-tag ${badgeClass}">${BT_UI.escapeHtml(status)}</span></td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            ${btns.join("")}
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="4">No matching ${BT_UI.escapeHtml(this.activeAppTab.toLowerCase())} creator applications.</td></tr>`;
  },

  async appAction(actionName, applicationId, btn = null) {
    await withButtonLoading(btn, "Working...", async () => {
      try {
        await BT_API.request(actionName, { applicationId });
        BT_UI.toast(`Action "${actionName}" completed.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  getCreatorServiceCap(tier) {
    const cfgSlots = this.state && this.state.settings && this.state.settings.slots && this.state.settings.slots.creator;
    if (cfgSlots && cfgSlots[tier] && cfgSlots[tier].service !== undefined) {
      return Number(cfgSlots[tier].service);
    }
    if (tier === "Master") return 30;
    if (tier === "Super") return 10;
    return 5;
  },

  toggleCreatorRow(creatorId) {
    if (this.expandedCreatorIds.has(creatorId)) {
      this.expandedCreatorIds.delete(creatorId);
      if (this.pendingStatusAction && this.pendingStatusAction.creatorId === creatorId) {
        this.pendingStatusAction = null;
      }
      if (this.pendingEmailCreatorId === creatorId) {
        this.pendingEmailCreatorId = null;
      }
    } else {
      this.expandedCreatorIds.add(creatorId);
    }
    this.renderCreators();
  },

  openStatusReasonPrompt(creatorId, nextStatus) {
    this.expandedCreatorIds.add(creatorId);
    this.pendingEmailCreatorId = null;
    this.pendingStatusAction = { creatorId, nextStatus };
    this.renderCreators();
    const input = document.getElementById(`creator-status-reason-${creatorId}`);
    if (input) input.focus();
  },

  cancelStatusReasonPrompt() {
    this.pendingStatusAction = null;
    this.renderCreators();
  },

  openSendCreatorEmailPrompt(creatorId) {
    this.expandedCreatorIds.add(creatorId);
    this.pendingStatusAction = null;
    this.pendingEmailCreatorId = this.pendingEmailCreatorId === creatorId ? null : creatorId;
    this.renderCreators();
    const subj = document.getElementById(`creator-email-subject-${creatorId}`);
    if (subj) subj.focus();
  },

  cancelSendCreatorEmailPrompt() {
    this.pendingEmailCreatorId = null;
    this.renderCreators();
  },

  getCreatorJoinedDate(creator) {
    const raw =
      creator.CreatedAt ||
      creator.JoinedAt ||
      creator.RegisteredAt ||
      creator.ActivatedAt ||
      creator.UpdatedAt;
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  },

  getCreatorWhatTheyOffer(creator) {
    const parts = [];
    if (creator.Tagline) parts.push(`<strong>${BT_UI.escapeHtml(creator.Tagline)}</strong>`);
    const offerings = creator.ServiceCategories || creator.ServicesOffered || creator.Categories || "";
    if (offerings) parts.push(`<small>${BT_UI.escapeHtml(offerings)}</small>`);
    if (!parts.length && creator.Bio) {
      const bio = String(creator.Bio).trim();
      parts.push(`<small>${BT_UI.escapeHtml(bio.slice(0, 110))}${bio.length > 110 ? "..." : ""}</small>`);
    }
    return parts.join("<br>") || "<small>—</small>";
  },

  getCreatorSlotAndPremadeStats(creator) {
    const tier = creator.MembershipTier || "Free";
    const defaultCap = this.getCreatorServiceCap(tier);
    const availableSlots = creator.ServiceSlotLimit !== undefined && creator.ServiceSlotLimit !== "" && creator.ServiceSlotLimit !== null
      ? Number(creator.ServiceSlotLimit)
      : (creator.AvailableServiceSlots !== undefined && creator.AvailableServiceSlots !== "" && creator.AvailableServiceSlots !== null
          ? Number(creator.AvailableServiceSlots)
          : defaultCap);

    const services = (this.state && this.state.services) || [];
    const premades = (this.state && this.state.premades) || [];

    const usedSlots = services.filter((s) => {
      const sameCreator =
        (creator.CreatorID && s.CreatorID === creator.CreatorID) ||
        (creator.Username && s.CreatorUsername === creator.Username);
      if (!sameCreator) return false;
      const approval = String(s.ApprovalStatus || "");
      const st = String(s.Status || "");
      return !["Archived", "Deleted"].includes(approval) && !["Archived", "Deleted", "Draft"].includes(st);
    }).length;

    const premadesPosted = premades.filter((p) => {
      const sameCreator =
        (creator.CreatorID && p.CreatorID === creator.CreatorID) ||
        (creator.Username && p.CreatorUsername === creator.Username);
      if (!sameCreator) return false;
      const approval = String(p.ApprovalStatus || "");
      return !["Archived", "Deleted"].includes(approval);
    }).length;

    const premadeCapRaw =
      this.state &&
      this.state.settings &&
      this.state.settings.slots &&
      this.state.settings.slots.creator &&
      this.state.settings.slots.creator[tier]
        ? this.state.settings.slots.creator[tier].premade
        : "unlimited";

    const premadeLimitLabel =
      String(premadeCapRaw).toLowerCase() === "unlimited" || premadeCapRaw === -1
        ? "Unlimited"
        : String(premadeCapRaw);

    return {
      usedSlots,
      availableSlots: Number.isNaN(availableSlots) ? defaultCap : availableSlots,
      premadesPosted,
      premadeLimitLabel
    };
  },

  hasActiveCreatorFilters() {
    const f = this.creatorFilters;
    return Boolean(f.query || f.tier || f.status || f.category || f.dateFrom || f.dateTo);
  },

  ensureCreatorTableStructure() {
    const tbody = document.getElementById("admin-creators-tbody");
    if (!tbody) return null;
    const table = tbody.closest("table");
    const tableWrap = tbody.closest(".table-wrap");
    if (!table || !tableWrap) return tbody;

    let controlsHost = document.getElementById("admin-creators-controls-host");
    if (!controlsHost) {
      controlsHost = document.createElement("div");
      controlsHost.id = "admin-creators-controls-host";
      tableWrap.parentNode.insertBefore(controlsHost, tableWrap);
    }

    const categories = ((this.state && this.state.categories) || [])
      .map((c) => c.CategoryName)
      .filter(Boolean);
    const uniqueCats = [...new Set(categories)];

    const f = this.creatorFilters;
    const activeBadge = this.hasActiveCreatorFilters() ? " *" : "";

    controlsHost.innerHTML = `
      <div class="admin-creators-toolbar">
        <input type="search"
          id="creators-search-input"
          class="form-control"
          style="flex:1 1 260px; max-width:420px;"
          value="${BT_UI.escapeHtml(f.query)}"
          placeholder="Search creator name, @username, email, or what they offer..." />
        <button type="button"
          id="creators-toggle-filters-btn"
          class="btn btn-sm ${this.creatorFiltersOpen ? "btn-lime" : "btn-white"}"
          aria-expanded="${this.creatorFiltersOpen ? "true" : "false"}">
          ${this.creatorFiltersOpen ? `Hide Filters${activeBadge} &#9652;` : `Filters${activeBadge} &#9662;`}
        </button>
      </div>

      <div id="creators-filter-panel" class="admin-creators-filter-panel" style="display:${this.creatorFiltersOpen ? "block" : "none"};">
        <div class="admin-creators-filter-grid">
          <div class="form-group" style="margin:0;">
            <label for="creators-filter-tier">Tier</label>
            <select id="creators-filter-tier" class="form-control">
              <option value="">All Tiers</option>
              <option value="Free" ${f.tier === "Free" ? "selected" : ""}>Free</option>
              <option value="Super" ${f.tier === "Super" ? "selected" : ""}>Super</option>
              <option value="Master" ${f.tier === "Master" ? "selected" : ""}>Master</option>
            </select>
          </div>

          <div class="form-group" style="margin:0;">
            <label for="creators-filter-status">Status</label>
            <select id="creators-filter-status" class="form-control">
              <option value="">All Statuses</option>
              <option value="Active" ${f.status === "Active" ? "selected" : ""}>Active</option>
              <option value="Suspended" ${f.status === "Suspended" ? "selected" : ""}>Suspended</option>
              <option value="Inactive" ${f.status === "Inactive" ? "selected" : ""}>Inactive</option>
            </select>
          </div>

          <div class="form-group" style="margin:0;">
            <label for="creators-filter-category">Category</label>
            <select id="creators-filter-category" class="form-control">
              <option value="">All Categories</option>
              ${uniqueCats.map((cat) => `<option value="${BT_UI.escapeHtml(cat)}" ${f.category === cat ? "selected" : ""}>${BT_UI.escapeHtml(cat)}</option>`).join("")}
            </select>
          </div>

          <div class="form-group" style="margin:0;">
            <label for="creators-filter-from">Joined From</label>
            <input type="date" id="creators-filter-from" class="form-control" value="${BT_UI.escapeHtml(f.dateFrom)}" />
          </div>

          <div class="form-group" style="margin:0;">
            <label for="creators-filter-to">Joined To</label>
            <input type="date" id="creators-filter-to" class="form-control" value="${BT_UI.escapeHtml(f.dateTo)}" />
          </div>

          <div style="display:flex; gap:0.4rem;">
            <button type="button" id="creators-reset-filters-btn" class="btn btn-sm btn-white" style="width:100%;">Reset</button>
          </div>
        </div>
      </div>
    `;

    const thead = table.querySelector("thead");
    if (thead) {
      thead.innerHTML = `
        <tr>
          <th>Creator</th>
          <th>Tier &amp; Status</th>
          <th>What They Offer</th>
          <th>Premade</th>
          <th>Services</th>
          <th style="text-align:right;">Actions</th>
        </tr>
      `;
    }

    const searchInput = document.getElementById("creators-search-input");
    const toggleBtn = document.getElementById("creators-toggle-filters-btn");
    const tierSelect = document.getElementById("creators-filter-tier");
    const statusSelect = document.getElementById("creators-filter-status");
    const catSelect = document.getElementById("creators-filter-category");
    const fromInput = document.getElementById("creators-filter-from");
    const toInput = document.getElementById("creators-filter-to");
    const resetBtn = document.getElementById("creators-reset-filters-btn");

    if (searchInput) {
      searchInput.oninput = () => {
        this.creatorFilters.query = searchInput.value.trim().toLowerCase();
        this.renderCreators();
      };
    }
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        this.creatorFiltersOpen = !this.creatorFiltersOpen;
        this.renderCreators();
      };
    }
    if (tierSelect) {
      tierSelect.onchange = () => {
        this.creatorFilters.tier = tierSelect.value;
        this.renderCreators();
      };
    }
    if (statusSelect) {
      statusSelect.onchange = () => {
        this.creatorFilters.status = statusSelect.value;
        this.renderCreators();
      };
    }
    if (catSelect) {
      catSelect.onchange = () => {
        this.creatorFilters.category = catSelect.value;
        this.renderCreators();
      };
    }
    if (fromInput) {
      fromInput.onchange = () => {
        this.creatorFilters.dateFrom = fromInput.value;
        this.renderCreators();
      };
    }
    if (toInput) {
      toInput.onchange = () => {
        this.creatorFilters.dateTo = toInput.value;
        this.renderCreators();
      };
    }
    if (resetBtn) {
      resetBtn.onclick = () => {
        this.creatorFilters = {
          query: "",
          tier: "",
          status: "",
          category: "",
          dateFrom: "",
          dateTo: ""
        };
        this.renderCreators();
      };
    }

    return tbody;
  },

  matchesCreatorFilters(creator) {
    const f = this.creatorFilters;
    const tier = String(creator.MembershipTier || "Free");
    const status = String(creator.AccountStatus || "Active");

    if (f.tier && tier.toLowerCase() !== f.tier.toLowerCase()) {
      return false;
    }

    if (f.status && status.toLowerCase() !== f.status.toLowerCase()) {
      return false;
    }

    const creatorServices = ((this.state && this.state.services) || []).filter((s) =>
      (creator.CreatorID && s.CreatorID === creator.CreatorID) ||
      (creator.Username && s.CreatorUsername === creator.Username)
    );
    const creatorPremades = ((this.state && this.state.premades) || []).filter((p) =>
      (creator.CreatorID && p.CreatorID === creator.CreatorID) ||
      (creator.Username && p.CreatorUsername === creator.Username)
    );

    const combinedText = [
      creator.CreatorID,
      creator.CreatorName,
      creator.Username,
      creator.Email,
      creator.PublicEmail,
      creator.Tagline,
      creator.Bio,
      creator.ServiceCategories,
      creator.ServicesOffered,
      creator.Categories,
      ...creatorServices.map((s) => `${s.Title || ""} ${s.Category || ""}`),
      ...creatorPremades.map((p) => `${p.Title || ""} ${p.Category || ""}`)
    ]
      .map((x) => String(x || ""))
      .join(" ")
      .toLowerCase();

    if (f.category) {
      const catNeedle = f.category.toLowerCase();
      const hasCatInCreator = combinedText.includes(catNeedle);
      const hasCatInListings =
        creatorServices.some((s) => String(s.Category || "").toLowerCase() === catNeedle) ||
        creatorPremades.some((p) => String(p.Category || "").toLowerCase() === catNeedle);
      if (!hasCatInCreator && !hasCatInListings) return false;
    }

    if (f.query && !combinedText.includes(f.query)) {
      return false;
    }

    const joinedDate = this.getCreatorJoinedDate(creator);
    if (f.dateFrom) {
      if (!joinedDate) return false;
      const start = new Date(`${f.dateFrom}T00:00:00`);
      if (joinedDate < start) return false;
    }
    if (f.dateTo) {
      if (!joinedDate) return false;
      const end = new Date(`${f.dateTo}T23:59:59.999`);
      if (joinedDate > end) return false;
    }

    return true;
  },

  renderCreators() {
    const tbody = this.ensureCreatorTableStructure();
    if (!tbody) return;

    const allCreators = (this.state && this.state.creators) || [];
    const list = allCreators.filter((c) => this.matchesCreatorFilters(c));

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6">No matching creators found.</td></tr>`;
      return;
    }

    const pencilSvg = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 20h9"></path>
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
      </svg>
    `;

    const arrowSvg = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;

    const rowsHtml = list.map((c) => {
      const safeId = BT_UI.escapeHtml(c.CreatorID || "");
      const tier = c.MembershipTier || "Free";
      const memStatus = c.MembershipStatus || "Active";
      const accStatus = c.AccountStatus || "Active";
      const isExpanded = this.expandedCreatorIds.has(c.CreatorID);
      const stats = this.getCreatorSlotAndPremadeStats(c);
      const joinedDate = this.getCreatorJoinedDate(c);

      const statusLabel = accStatus === "Active" ? "Active" : `${accStatus} (${memStatus})`;
      const statusPillClass = accStatus === "Active" ? "status-pill status-active" : "status-pill";
      const expText = c.MembershipExpiresAt ? `<br><small>Expires: ${BT_UI.escapeHtml(BT_UI.formatDate(c.MembershipExpiresAt))}</small>` : "";
      const joinedText = joinedDate ? `<br><small>Joined: ${BT_UI.escapeHtml(BT_UI.formatDate(joinedDate))}</small>` : "";

      const nextStatus = accStatus === "Active" ? "Suspended" : "Active";
      const statusActionLabel = accStatus === "Active" ? "Suspend" : "Re-activate";
      const profileHref = `creator-profile.html?id=${encodeURIComponent(c.CreatorID || "")}`;

      const showReasonRow =
        this.pendingStatusAction &&
        this.pendingStatusAction.creatorId === c.CreatorID &&
        this.pendingStatusAction.nextStatus === nextStatus;

      const showEmailRow = this.pendingEmailCreatorId === c.CreatorID;

      const mainRow = `
        <tr>
          <td>
            <strong>${BT_UI.escapeHtml(c.CreatorName || "")}</strong>
            ${c.Username ? `<br><small>(@${BT_UI.escapeHtml(c.Username)})</small>` : ""}
            ${BT_UI.verifiedBadge(c.IsVerified)}
            ${joinedText}
          </td>
          <td>
            <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)} Creator</span>
            <span class="${statusPillClass}">${BT_UI.escapeHtml(statusLabel)}</span>
            ${expText}
          </td>
          <td>${this.getCreatorWhatTheyOffer(c)}</td>
          <td>
            <strong>${Number(stats.premadesPosted)}</strong> posted<br>
            <small>Limit: ${BT_UI.escapeHtml(stats.premadeLimitLabel)}</small>
          </td>
          <td>
            <strong>${Number(stats.usedSlots)} / ${Number(stats.availableSlots)}</strong>
            <button type="button"
              class="admin-inline-edit-btn"
              title="Edit available service slots"
              aria-label="Edit available service slots"
              onclick="event.stopPropagation(); BT_ADMIN.editServiceSlots('${safeId}', ${Number(stats.availableSlots)}, this)">
              ${pencilSvg}
            </button>
          </td>
          <td style="text-align:right;">
            <button type="button"
              class="admin-expand-btn ${isExpanded ? "is-open" : ""}"
              title="${isExpanded ? "Hide actions" : "Show actions"}"
              aria-label="${isExpanded ? "Hide actions" : "Show actions"}"
              aria-expanded="${isExpanded ? "true" : "false"}"
              onclick="event.stopPropagation(); BT_ADMIN.toggleCreatorRow('${safeId}')">
              ${arrowSvg}
            </button>
          </td>
        </tr>
      `;

      if (!isExpanded) return mainRow;

      const actionRow = `
        <tr class="admin-action-drawer-row">
          <td colspan="6">
            <div class="admin-action-drawer-panel">
              <div class="admin-action-drawer-buttons">
                <a href="${BT_UI.escapeHtml(profileHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-aqua">View Profile</a>
                <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.changeCreatorMembership('${safeId}','${BT_UI.escapeHtml(tier)}','${BT_UI.escapeHtml(memStatus)}', this)">Change Tier</button>
                <button type="button" class="btn btn-sm btn-white" onclick="BT_ADMIN.openSendCreatorEmailPrompt('${safeId}')">Send Email</button>
                <button type="button" class="btn btn-sm ${accStatus === "Active" ? "btn-pink" : "btn-white"}" onclick="BT_ADMIN.openStatusReasonPrompt('${safeId}','${nextStatus}')">
                  ${statusActionLabel}
                </button>
              </div>

              ${showEmailRow ? `
                <div class="admin-compose-box">
                  <input type="text"
                    id="creator-email-subject-${safeId}"
                    class="form-control"
                    placeholder="Email subject..." />
                  <textarea
                    id="creator-email-body-${safeId}"
                    class="form-control"
                    rows="3"
                    placeholder="Write your message to this creator..."></textarea>
                  <div class="admin-compose-actions">
                    <button type="button"
                      class="btn btn-sm btn-lime"
                      onclick="BT_ADMIN.sendDirectCreatorEmail('${safeId}', this)">
                      Send Email
                    </button>
                    <button type="button"
                      class="btn btn-sm btn-white"
                      onclick="BT_ADMIN.cancelSendCreatorEmailPrompt()">
                      Cancel
                    </button>
                  </div>
                </div>
              ` : ""}

              ${showReasonRow ? `
                <div class="admin-status-reason-box">
                  <input type="text"
                    id="creator-status-reason-${safeId}"
                    class="form-control"
                    placeholder="Enter reason to email creator for ${nextStatus === "Suspended" ? "suspending" : "re-activating"} account..." />
                  <button type="button"
                    class="btn btn-sm ${nextStatus === "Suspended" ? "btn-pink" : "btn-lime"}"
                    onclick="BT_ADMIN.confirmCreatorStatusChange('${safeId}','${nextStatus}', this)">
                    Send Email &amp; ${statusActionLabel}
                  </button>
                  <button type="button"
                    class="btn btn-sm btn-white"
                    onclick="BT_ADMIN.cancelStatusReasonPrompt()">
                    Cancel
                  </button>
                </div>
              ` : ""}
            </div>
          </td>
        </tr>
      `;

      return mainRow + actionRow;
    });

    tbody.innerHTML = rowsHtml.join("");
  },

  async sendDirectCreatorEmail(creatorId, btn = null) {
    const subjEl = document.getElementById(`creator-email-subject-${creatorId}`);
    const bodyEl = document.getElementById(`creator-email-body-${creatorId}`);
    const subject = subjEl ? subjEl.value.trim() : "";
    const message = bodyEl ? bodyEl.value.trim() : "";

    if (!subject || !message) {
      BT_UI.toast("Please enter both a subject and a message before sending.");
      return;
    }

    await withButtonLoading(btn, "Sending...", async () => {
      try {
        await BT_API.request("sendCreatorEmail", {
          creatorId,
          subject,
          message
        });
        this.pendingEmailCreatorId = null;
        BT_UI.toast("Email sent to creator.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async editServiceSlots(creatorId, currentAvailableSlots, btn = null) {
    const val = prompt("Enter available service slots for this creator:", String(currentAvailableSlots ?? 5));
    if (val === null) return;
    const parsed = Number(val);
    if (Number.isNaN(parsed) || parsed < 0) {
      BT_UI.toast("Please enter a valid number of service slots (0 or higher).");
      return;
    }

    await withButtonLoading(btn, "Saving...", async () => {
      try {
        await BT_API.request("updateCreatorServiceSlots", {
          creatorId,
          availableServiceSlots: Math.floor(parsed)
        });
        BT_UI.toast("Creator service slots updated.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async confirmCreatorStatusChange(creatorId, accountStatus, btn = null) {
    const input = document.getElementById(`creator-status-reason-${creatorId}`);
    const reason = input ? input.value.trim() : "";
    if (!reason) {
      BT_UI.toast(`Please enter a reason to email the creator before ${accountStatus === "Suspended" ? "suspending" : "re-activating"}.`);
      if (input) input.focus();
      return;
    }

    await withButtonLoading(btn, "Sending...", async () => {
      try {
        await BT_API.request("updateCreator", {
          creatorId,
          accountStatus,
          reason,
          sendEmail: true
        });
        this.pendingStatusAction = null;
        BT_UI.toast(`Creator marked as ${accountStatus} and email sent.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderMembershipRequests() {
    const tbody = document.getElementById("admin-memberships-tbody");
    if (!tbody) return;
    const list = (this.state && (this.state.membershipRequests || this.state.membershipUpgrades)) || [];
    tbody.innerHTML = list.length ? list.map((r) => {
      const reqId = BT_UI.escapeHtml(r.RequestID);
      const isConfirmed = String(r.PaymentStatus || "") === "Paid" || String(r.RequestStatus || "") === "Active";
      return `
        <tr>
          <td>
            <strong>${BT_UI.escapeHtml(r.MemberName || r.MemberID)}</strong>
            <span class="tier-badge">${BT_UI.escapeHtml(r.Role || "")}</span><br>
            <small>${BT_UI.escapeHtml(r.Email || "")} &bull; ID: ${BT_UI.escapeHtml(r.MemberID)}</small>
          </td>
          <td>
            <strong>${BT_UI.escapeHtml(r.TargetTier)}</strong> (${BT_UI.escapeHtml(r.BillingCycle || "monthly")})<br>
            <small>$${BT_UI.escapeHtml(String(r.Amount ?? ""))} ${BT_UI.escapeHtml(String(r.Currency || "USD"))}</small>
          </td>
          <td>
            ${BT_UI.escapeHtml(r.RequestStatus || "Pending")} / ${BT_UI.escapeHtml(r.PaymentStatus || "Unpaid")}<br>
            <small>Invoice: ${BT_UI.escapeHtml(r.InvoiceID || "Not recorded")}</small>
          </td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-aqua" onclick="BT_ADMIN.recordInvoice('Membership','${reqId}', this)">Record Invoice Sent</button>
            ${!isConfirmed
              ? `<button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.confirmMembershipUpgrade('${reqId}', this)">Confirm Payment &amp; Activate</button>`
              : `<span class="status-pill status-active">Activated</span>`}
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="4">No membership upgrade or renewal requests yet.</td></tr>`;
  },

  async confirmMembershipUpgrade(requestId, btn = null) {
    if (!confirm("Confirm PayPal payment received and activate this membership tier now?")) return;
    await withButtonLoading(btn, "Activating...", async () => {
      try {
        await BT_API.request("confirmMembershipPayment", { requestId });
        BT_UI.toast("Membership payment confirmed and tier activated!");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async changeCreatorMembership(creatorId, currentTier, currentStatus, btn = null) {
    const tierInput = prompt("Enter Creator Membership Tier (Free, Super, or Master):", currentTier || "Free");
    if (tierInput === null) return;
    const tier = tierInput.trim();
    if (!["Free", "Super", "Master"].includes(tier)) {
      BT_UI.toast("Tier must be Free, Super, or Master.");
      return;
    }

    const statusInput = prompt("Enter Membership Status (Active, Expired, Cancelled, or Pending payment):", currentStatus || "Active");
    if (statusInput === null) return;
    const status = statusInput.trim() || "Active";

    let billingCycle = "Free";
    let durationDays = "";
    if (tier !== "Free") {
      const cycleInput = prompt("Billing Cycle (monthly or yearly):", "monthly");
      if (cycleInput === null) return;
      billingCycle = cycleInput.trim().toLowerCase() === "yearly" ? "yearly" : "monthly";

      const daysInput = prompt("Duration in days (leave blank for default 30/365):", "");
      if (daysInput === null) return;
      durationDays = daysInput.trim();
    }

    await withButtonLoading(btn, "Saving...", async () => {
      try {
        await BT_API.request("updateMemberMembership", {
          role: "Creator",
          memberId: creatorId,
          tier,
          status,
          billingCycle,
          durationDays: durationDays ? Number(durationDays) : undefined
        });
        BT_UI.toast(`Creator membership updated to ${tier} (${status}).`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderVerifications() {
    const tbody = document.getElementById("admin-verif-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.verificationRequests) || [];
    tbody.innerHTML = list.length ? list.map((v) => {
      const safeUrl = BT_UI.escapeHtml(BT_UI.safeUrl(v.PortfolioURL, ""));
      return `
        <tr>
          <td>${BT_UI.escapeHtml(v.CreatorID)} — ${BT_UI.escapeHtml(v.ApplicantDetails)}</td>
          <td>${safeUrl ? `<a href="${safeUrl}" target="_blank" rel="noopener">${BT_UI.escapeHtml(v.PortfolioURL)}</a>` : "—"}</td>
          <td>${BT_UI.escapeHtml(v.Status)}</td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.reviewVerif('${BT_UI.escapeHtml(v.RequestID)}','Verified', this)">Approve</button>
            <button type="button" class="btn btn-sm btn-pink" onclick="BT_ADMIN.reviewVerif('${BT_UI.escapeHtml(v.RequestID)}','Verification Declined', this)">Decline</button>
            <button type="button" class="btn btn-sm btn-white" onclick="BT_ADMIN.reviewVerif('${BT_UI.escapeHtml(v.RequestID)}','More Information Required', this)">Request Info</button>
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="4">No verification requests.</td></tr>`;
  },

  async reviewVerif(requestId, status, btn = null) {
    const notes = prompt("Optional admin review notes:") || "";
    await withButtonLoading(btn, "Updating...", async () => {
      try {
        await BT_API.request("reviewVerificationRequest", { requestId, status, adminNotes: notes });
        BT_UI.toast(`Verification marked as ${status}.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderPremades() {
    const tbody = document.getElementById("admin-premades-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.premades) || [];
    tbody.innerHTML = list.length ? list.map((p) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(p.Title)}</strong><br><small>${BT_UI.escapeHtml(p.CreatorName)} &bull; ${BT_UI.escapeHtml(p.Category)}</small></td>
        <td>$${Number(p.Price || 0).toFixed(0)}</td>
        <td>${BT_UI.escapeHtml(p.ApprovalStatus)} (${BT_UI.escapeHtml(p.Availability)})</td>
        <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.listingAction('approvePremade','${BT_UI.escapeHtml(p.CreatorID)}','${BT_UI.escapeHtml(p.ID)}', this)">Approve</button>
          <button type="button" class="btn btn-sm btn-pink" onclick="BT_ADMIN.listingAction('rejectPremade','${BT_UI.escapeHtml(p.CreatorID)}','${BT_UI.escapeHtml(p.ID)}', this)">Reject</button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="4">No premades across creators.</td></tr>`;
  },

  renderServices() {
    const tbody = document.getElementById("admin-services-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.services) || [];
    tbody.innerHTML = list.length ? list.map((s) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(s.Title)}</strong><br><small>${BT_UI.escapeHtml(s.CreatorName)} &bull; ${BT_UI.escapeHtml(s.Category)}</small></td>
        <td>${BT_UI.formatServicePrice(s)}</td>
        <td>${BT_UI.escapeHtml(s.ApprovalStatus)}</td>
        <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.listingAction('approveService','${BT_UI.escapeHtml(s.CreatorID)}','${BT_UI.escapeHtml(s.ServiceID)}', this)">Approve</button>
          <button type="button" class="btn btn-sm btn-pink" onclick="BT_ADMIN.listingAction('rejectService','${BT_UI.escapeHtml(s.CreatorID)}','${BT_UI.escapeHtml(s.ServiceID)}', this)">Reject</button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="4">No services across creators.</td></tr>`;
  },

  renderProjects() {
    const tbody = document.getElementById("admin-projects-tbody");
    if (!tbody) return;
    const list = (this.state && (this.state.projects || this.state.bookishProjects)) || [];
    tbody.innerHTML = list.length ? list.map((p) => {
      const pid = BT_UI.escapeHtml(p.ProjectID);
      const status = String(p.Status || "Open");
      return `
        <tr>
          <td>
            <strong>${BT_UI.escapeHtml(p.Title)}</strong><br>
            <small>${BT_UI.escapeHtml(p.Category || "")} &bull; Budget: ${BT_UI.escapeHtml(p.BudgetRange || "Flexible")} &bull; ${Number(p.BidCount || 0)} bids</small>
          </td>
          <td>
            <strong>${BT_UI.escapeHtml(p.AuthorName || p.AuthorID)}</strong><br>
            <small>${BT_UI.escapeHtml(p.AuthorTier || "Free")} Author &bull; ${BT_UI.formatDate(p.CreatedAt)}</small>
          </td>
          <td><span class="status-pill">${BT_UI.escapeHtml(status)}</span></td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            ${status !== "Closed"
              ? `<button type="button" class="btn btn-sm btn-white" onclick="BT_ADMIN.updateProjectStatusAdmin('${pid}','Closed', this)">Close</button>`
              : `<button type="button" class="btn btn-sm btn-aqua" onclick="BT_ADMIN.updateProjectStatusAdmin('${pid}','Open', this)">Reopen</button>`}
            <button type="button" class="btn btn-sm btn-pink" onclick="BT_ADMIN.deleteProjectAdmin('${pid}', this)">Delete</button>
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="4">No project listings posted yet.</td></tr>`;
  },

  async updateProjectStatusAdmin(projectId, status, btn = null) {
    await withButtonLoading(btn, "Updating...", async () => {
      try {
        await BT_API.request("adminUpdateProjectStatus", { projectId, status });
        BT_UI.toast(`Project marked as ${status}.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async deleteProjectAdmin(projectId, btn = null) {
    if (!confirm("Delete this project and its bids permanently?")) return;
    await withButtonLoading(btn, "Deleting...", async () => {
      try {
        await BT_API.request("deleteProjectAsAdmin", { projectId });
        BT_UI.toast("Project deleted.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async listingAction(actionName, creatorId, itemId, btn = null) {
    await withButtonLoading(btn, "Working...", async () => {
      try {
        await BT_API.request(actionName, { creatorId, itemId });
        BT_UI.toast("Listing status updated.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderFeaturedRequests() {
    const tbody = document.getElementById("admin-featured-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.featuredRequests) || [];
    tbody.innerHTML = list.length ? list.map((r) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(r.RequestID)}</strong><br><small>${BT_UI.escapeHtml(r.CreatorID)} &bull; ${BT_UI.escapeHtml(r.ItemType)} (${BT_UI.escapeHtml(r.ItemID)})</small></td>
        <td>$${BT_UI.escapeHtml(String(r.Amount ?? ""))} ${BT_UI.escapeHtml(String(r.Currency || "")) }<br><small>Invoice: ${BT_UI.escapeHtml(r.InvoiceID || "Not recorded")}</small></td>
        <td>${BT_UI.escapeHtml(r.RequestStatus)} / ${BT_UI.escapeHtml(r.PaymentStatus)}</td>
        <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-aqua" onclick="BT_ADMIN.recordInvoice('Featured','${BT_UI.escapeHtml(r.RequestID)}', this)">Record Invoice Sent</button>
          <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.confirmPayment('Featured','${BT_UI.escapeHtml(r.RequestID)}', this)">Confirm Payment &amp; Activate</button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="4">No featured listing requests.</td></tr>`;
  },

  renderSlotRequests() {
    const tbody = document.getElementById("admin-slots-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.slotPurchaseRequests) || [];
    tbody.innerHTML = list.length ? list.map((r) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(r.PackageName)}</strong> (+${BT_UI.escapeHtml(String(r.AdditionalSlots ?? 0))} slots)<br><small>Creator: ${BT_UI.escapeHtml(r.CreatorID)}</small></td>
        <td>$${BT_UI.escapeHtml(String(r.Amount ?? ""))} ${BT_UI.escapeHtml(String(r.Currency || ""))}<br><small>Invoice: ${BT_UI.escapeHtml(r.InvoiceID || "Not recorded")}</small></td>
        <td>${BT_UI.escapeHtml(r.RequestStatus)} / ${BT_UI.escapeHtml(r.PaymentStatus)}</td>
        <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-aqua" onclick="BT_ADMIN.recordInvoice('Slots','${BT_UI.escapeHtml(r.RequestID)}', this)">Record Invoice Sent</button>
          <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.confirmPayment('Slots','${BT_UI.escapeHtml(r.RequestID)}', this)">Confirm Payment &amp; Activate</button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="4">No slot purchase requests.</td></tr>`;
  },

  async recordInvoice(requestType, requestId, btn = null) {
    const invoiceId = prompt("Enter PayPal Invoice ID:");
    if (!invoiceId) return;
    const invoiceReference = prompt("Optional Invoice Reference or URL:") || "";
    await withButtonLoading(btn, "Saving...", async () => {
      try {
        await BT_API.request("markInvoiceSent", {
          requestType,
          requestId,
          invoiceId,
          invoiceDate: new Date().toISOString(),
          invoiceReference
        });
        BT_UI.toast("PayPal invoice recorded as Sent.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async confirmPayment(requestType, requestId, btn = null) {
    if (!confirm("Confirm manual PayPal payment has been received and activate benefit now?")) return;
    await withButtonLoading(btn, "Activating...", async () => {
      try {
        await BT_API.request("confirmManualPayment", { requestType, requestId });
        BT_UI.toast("Payment confirmed and benefit activated!");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderAuthors() {
    const tbody = document.getElementById("admin-authors-tbody");
    if (!tbody) return;
    const list = (this.state && this.state.authors) || [];
    tbody.innerHTML = list.length ? list.map((a) => {
      const tier = a.MembershipTier || "Free";
      const memStatus = a.MembershipStatus || "Active";
      const expText = a.MembershipExpiresAt ? `<br><small>Expires: ${BT_UI.escapeHtml(BT_UI.formatDate(a.MembershipExpiresAt))}</small>` : "";

      return `
        <tr>
          <td><strong>${BT_UI.escapeHtml(a.FullName)}</strong><br><small>${BT_UI.escapeHtml(a.Email)}</small></td>
          <td>
            <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)} Author</span>
            <span class="status-pill">${BT_UI.escapeHtml(memStatus)}</span><br>
            <small>Account: ${BT_UI.escapeHtml(a.AccountStatus)}</small>${expText}
          </td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-lime" onclick="BT_ADMIN.changeAuthorMembership('${BT_UI.escapeHtml(a.AuthorID)}','${BT_UI.escapeHtml(tier)}','${BT_UI.escapeHtml(memStatus)}', this)">Change Tier</button>
            <button type="button" class="btn btn-sm btn-white" onclick="BT_ADMIN.toggleAuthor('${BT_UI.escapeHtml(a.AuthorID)}','${a.AccountStatus === 'Active' ? 'Suspended' : 'Active'}', this)">
              ${a.AccountStatus === 'Active' ? 'Suspend' : 'Reactivate'}
            </button>
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="3">No authors registered yet.</td></tr>`;
  },

  async changeAuthorMembership(authorId, currentTier, currentStatus, btn = null) {
    const tierInput = prompt("Enter Author Membership Tier (Free or Pro):", currentTier || "Free");
    if (tierInput === null) return;
    const tier = tierInput.trim();
    if (!["Free", "Pro"].includes(tier)) {
      BT_UI.toast("Tier must be Free or Pro.");
      return;
    }

    const statusInput = prompt("Enter Membership Status (Active, Expired, Cancelled, or Pending payment):", currentStatus || "Active");
    if (statusInput === null) return;
    const status = statusInput.trim() || "Active";

    let billingCycle = "Free";
    let durationDays = "";
    if (tier !== "Free") {
      const cycleInput = prompt("Billing Cycle (monthly or yearly):", "monthly");
      if (cycleInput === null) return;
      billingCycle = cycleInput.trim().toLowerCase() === "yearly" ? "yearly" : "monthly";

      const daysInput = prompt("Duration in days (leave blank for default 30/365):", "");
      if (daysInput === null) return;
      durationDays = daysInput.trim();
    }

    await withButtonLoading(btn, "Saving...", async () => {
      try {
        await BT_API.request("updateMemberMembership", {
          role: "Author",
          memberId: authorId,
          tier,
          status,
          billingCycle,
          durationDays: durationDays ? Number(durationDays) : undefined
        });
        BT_UI.toast(`Author membership updated to ${tier} (${status}).`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async toggleAuthor(authorId, accountStatus, btn = null) {
    await withButtonLoading(btn, "Updating...", async () => {
      try {
        await BT_API.request("updateAuthorStatus", { authorId, accountStatus });
        BT_UI.toast(`Author status set to ${accountStatus}.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderMessages() {
    const tbody = document.getElementById("admin-messages-tbody");
    if (!tbody) return;
    const msgs = (this.state && this.state.messages) || [];
    tbody.innerHTML = msgs.length ? msgs.slice(0, 50).map((m) => `
      <tr>
        <td>${BT_UI.escapeHtml(m.ConversationID)}</td>
        <td>${BT_UI.escapeHtml(m.SenderRole)} (${BT_UI.escapeHtml(m.SenderID)})</td>
        <td>${BT_UI.escapeHtml(m.MessageText)}</td>
        <td>${BT_UI.formatDate(m.Timestamp)}</td>
      </tr>
    `).join("") : `<tr><td colspan="4">No private messages recorded yet.</td></tr>`;
  },

  renderCategories() {
    const tbody = document.getElementById("admin-categories-tbody");
    if (!tbody) return;
    const cats = ((this.state && this.state.categories) || [])
      .slice()
      .sort((a, b) => Number(a.DisplayOrder || 0) - Number(b.DisplayOrder || 0));

    tbody.innerHTML = cats.length ? cats.map((c, idx) => {
      const isActive = String(c.Active).toLowerCase() === "true";
      const isFirst = idx === 0;
      const isLast = idx === cats.length - 1;
      const catId = BT_UI.escapeHtml(c.CategoryID);
      const catName = BT_UI.escapeHtml(c.CategoryName);
      const catType = BT_UI.escapeHtml(c.CategoryType || "Both");
      const catDesc = BT_UI.escapeHtml(c.Description || "");

      return `
        <tr>
          <td>
            <strong>${catName}</strong>
            ${catDesc ? `<br><small>${catDesc}</small>` : ""}
          </td>
          <td>${catType}</td>
          <td>${isActive ? "Active" : "Inactive"}</td>
          <td style="display:flex; gap:0.4rem; flex-wrap:wrap; align-items:center;">
            <button type="button" class="btn btn-sm btn-white" ${isFirst ? "disabled" : ""}
              onclick="BT_ADMIN.moveCategory('${catId}','up', this)" title="Move Up">&#8593; Up</button>
            <button type="button" class="btn btn-sm btn-white" ${isLast ? "disabled" : ""}
              onclick="BT_ADMIN.moveCategory('${catId}','down', this)" title="Move Down">&#8595; Down</button>
            <button type="button" class="btn btn-sm btn-aqua"
              data-edit-id="${catId}"
              data-edit-name="${catName}"
              data-edit-type="${catType}"
              data-edit-desc="${catDesc}"
              onclick="BT_ADMIN.editCategoryFromBtn(this)">Edit</button>
            <button type="button" class="btn btn-sm btn-white"
              data-cat-id="${catId}"
              data-cat-active="${isActive ? "false" : "true"}"
              onclick="BT_ADMIN.toggleCategoryFromBtn(this)">
              ${isActive ? "Deactivate" : "Activate"}
            </button>
            <button type="button" class="btn btn-sm btn-pink"
              data-cat-id="${catId}"
              data-cat-name="${catName}"
              onclick="BT_ADMIN.deleteCategoryFromBtn(this)">Delete</button>
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="4">No categories found.</td></tr>`;
  },

  async moveCategory(categoryId, direction, btn = null) {
    await withButtonLoading(btn, "Moving...", async () => {
      try {
        await BT_API.request("manageCategories", { subAction: "move", categoryId, direction });
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  editCategoryFromBtn(btn) {
    const categoryId = btn.dataset.editId;
    const currentName = btn.dataset.editName || "";
    const currentType = btn.dataset.editType || "Both";
    const currentDesc = btn.dataset.editDesc || "";

    const newName = prompt("Category Name:", currentName);
    if (newName === null) return;
    const trimmedName = newName.trim();
    if (!trimmedName) {
      BT_UI.toast("Category name cannot be empty.");
      return;
    }

    const newType = prompt("Type (Premade, Service, or Both):", currentType);
    if (newType === null) return;
    const trimmedType = newType.trim() || currentType;

    const newDesc = prompt("Description (optional):", currentDesc);
    if (newDesc === null) return;

    this.saveCategoryEdit(categoryId, trimmedName, trimmedType, newDesc.trim(), btn);
  },

  async saveCategoryEdit(categoryId, categoryName, categoryType, description, btn = null) {
    await withButtonLoading(btn, "Saving...", async () => {
      try {
        await BT_API.request("manageCategories", {
          subAction: "edit",
          categoryId,
          categoryName,
          categoryType,
          description
        });
        BT_UI.toast("Category updated.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  toggleCategoryFromBtn(btn) {
    return this.toggleCategory(btn.dataset.catId, btn.dataset.catActive, btn);
  },

  deleteCategoryFromBtn(btn) {
    return this.deleteCategory(btn.dataset.catId, btn.dataset.catName, btn);
  },

  async deleteCategory(categoryId, categoryName, btn = null) {
    if (!confirm(`Delete category "${categoryName}"? This cannot be undone.`)) return;
    await withButtonLoading(btn, "Deleting...", async () => {
      try {
        await BT_API.request("manageCategories", { subAction: "delete", categoryId });
        BT_UI.toast("Category deleted.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async toggleCategory(categoryId, active, btn = null) {
    await withButtonLoading(btn, "Updating...", async () => {
      try {
        await BT_API.request("manageCategories", { subAction: "toggle", categoryId, active });
        BT_UI.toast("Category updated.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderFeed() {
    const tbody = document.getElementById("admin-feed-tbody");
    if (!tbody) return;
    const entries = (this.state && this.state.activityFeed) || [];
    tbody.innerHTML = entries.length ? entries.map((e) => `
      <tr>
        <td>${BT_UI.escapeHtml(e.ActivityType)}</td>
        <td><strong>${BT_UI.escapeHtml(e.Title)}</strong><br><small>${BT_UI.escapeHtml(e.Description)}</small></td>
        <td>${BT_UI.escapeHtml(e.Status)}</td>
        <td>
          <button type="button" class="btn btn-sm btn-white" onclick="BT_ADMIN.hideFeed('${BT_UI.escapeHtml(e.ActivityID)}','${e.Status === 'Active' ? 'Hidden' : 'Active'}', this)">
            ${e.Status === 'Active' ? 'Hide' : 'Restore'}
          </button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="4">No feed items yet.</td></tr>`;
  },

  async hideFeed(activityId, status, btn = null) {
    await withButtonLoading(btn, "Updating...", async () => {
      try {
        await BT_API.request("moderateActivityEntry", { activityId, status });
        BT_UI.toast(`Feed item ${status}.`);
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderLog() {
    const tbody = document.getElementById("admin-log-tbody");
    if (!tbody) return;
    const logs = (this.state && this.state.activityLog) || [];
    tbody.innerHTML = logs.length ? logs.slice(0, 50).map((l) => `
      <tr>
        <td>${BT_UI.formatDate(l.Timestamp)}</td>
        <td>${BT_UI.escapeHtml(l.AdminID)}</td>
        <td><strong>${BT_UI.escapeHtml(l.Action)}</strong></td>
        <td>${BT_UI.escapeHtml(l.TargetType)} (${BT_UI.escapeHtml(l.TargetID)}) — ${BT_UI.escapeHtml(l.Details)}</td>
      </tr>
    `).join("") : `<tr><td colspan="4">No admin logs recorded yet.</td></tr>`;
  }
};

document.addEventListener("DOMContentLoaded", () => BT_ADMIN.init());
