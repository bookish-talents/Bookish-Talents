/**
 * Bookish Talents — Creator Dashboard (creator-dashboard.html)
 */
const BT_CREATOR_DASH = {
  data: null,
  categories: [],

  async init() {
    const session = BT_API.getSession();
    if (!session || session.role !== "Creator") {
      window.location.href = "login.html";
      return;
    }

    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((btn) => {
      btn.addEventListener("click", () => this.activateSection(btn.dataset.sec));
    });

    if (window.location.hash) {
      const h = window.location.hash.replace("#", "");
      if (document.getElementById(`sec-${h}`)) this.activateSection(h);
    }

    document.getElementById("creator-logout-btn").addEventListener("click", async () => {
      try { await BT_API.request("logout", {}); } catch (e) {}
      BT_API.clearSession();
      window.location.href = "index.html";
    });

    this.ensureArtOriginField();
    await this.refresh();
    await BT_MESSAGING.initDashboardPane("creator-messages-pane");
    this.bindForms();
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

  async refresh() {
    try {
      const [dash, cats] = await Promise.all([
        BT_API.request("getCreatorDashboard", {}),
        BT_API.request("getCategories", {})
      ]);
      this.data = dash;
      this.categories = cats.categories || [];
      this.renderOverview();
      this.renderPremades();
      this.renderServices();
      this.renderProfileForm();
      this.renderVerification();
      this.renderSlots();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  renderOverview() {
    const d = this.data;
    const premades = d.premades || [];
    const services = d.services || [];
    const slots = d.slotAllowance || { freeSlots: 10, purchasedSlots: 0, manualBonusSlots: 0, totalAllowance: 10, usedSlots: 0, remainingSlots: 10 };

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

    // Slot meter
    const pct = slots.totalAllowance > 0 ? Math.min(100, Math.round((slots.usedSlots / slots.totalAllowance) * 100)) : 100;
    document.getElementById("slot-summary-text").textContent =
      `${slots.freeSlots} Free + ${slots.purchasedSlots + (slots.manualBonusSlots || 0)} Additional = ${slots.totalAllowance} Total (${slots.usedSlots} / ${slots.totalAllowance} Used, ${slots.remainingSlots} Remaining)`;
    document.getElementById("slot-progress-fill").style.width = `${pct}%`;

    const fullMsg = document.getElementById("slot-limit-warning");
    const addPremadeBtn = document.getElementById("open-add-premade-btn");
    const addServiceBtn = document.getElementById("open-add-service-btn");
    const isFull = slots.remainingSlots <= 0;

    if (fullMsg) fullMsg.style.display = isFull ? "block" : "none";
    if (addPremadeBtn) addPremadeBtn.disabled = isFull;
    if (addServiceBtn) addServiceBtn.disabled = isFull;
  },

  renderPremades() {
    const tbody = document.getElementById("creator-premades-tbody");
    const list = this.data.premades || [];
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6">No premades created yet.</td></tr>`;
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
        <td>${String(p.IsFeatured).toLowerCase() === 'true' ? `Featured until ${BT_UI.formatDate(p.FeaturedUntil)}` : `<button type="button" class="btn btn-sm btn-lime" onclick="BT_CREATOR_DASH.openFeaturedModal('Premade','${BT_UI.escapeHtml(p.ID)}','${BT_UI.escapeHtml(p.Title)}')">Feature ($10)</button>`}</td>
        <td>
          <button type="button" class="btn btn-sm btn-white" onclick="BT_CREATOR_DASH.deletePremade('${BT_UI.escapeHtml(p.ID)}')">Archive</button>
        </td>
      </tr>
    `).join("");
  },

  renderServices() {
    const tbody = document.getElementById("creator-services-tbody");
    const list = this.data.services || [];
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6">No services created yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((s) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(s.Title)}</strong><br><small>${BT_UI.escapeHtml(s.Category)}</small></td>
        <td>${BT_UI.formatServicePrice(s)}</td>
        <td><span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(s.ApprovalStatus)}</span></td>
        <td>${String(s.IsFeatured).toLowerCase() === 'true' ? `Featured until ${BT_UI.formatDate(s.FeaturedUntil)}` : `<button type="button" class="btn btn-sm btn-lime" onclick="BT_CREATOR_DASH.openFeaturedModal('Service','${BT_UI.escapeHtml(s.ServiceID)}','${BT_UI.escapeHtml(s.Title)}')">Feature ($10)</button>`}</td>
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
    document.getElementById("verif-current-status").textContent = c.VerificationStatus || "Not Requested";
    const form = document.getElementById("verification-request-form");
    if (c.VerificationStatus === "Verified" || c.VerificationStatus === "Pending Review") {
      form.style.display = "none";
    } else {
      form.style.display = "block";
    }
  },

  renderSlots() {
    const pkgListEl = document.getElementById("slot-packages-cards");
    pkgListEl.innerHTML = window.BT_CONFIG.SLOT_PACKAGES.map((pkg) => `
      <div class="stat-card lavender">
        <div class="sticker-tag">${pkg.name} Package</div>
        <h3 style="margin-top:0.75rem;">+${pkg.slots} Listing Slots</h3>
        <div class="stat-number">$${pkg.price} <small style="font-size:0.9rem; font-family:var(--font-sans);">/ year</small></div>
        <p style="font-size:0.86rem; margin:0.65rem 0 1rem;">Active for 12 months from payment confirmation. Shared across premades &amp; services.</p>
        <button type="button" class="btn btn-pink btn-sm" onclick="BT_CREATOR_DASH.requestSlotPackage('${pkg.name}')">Request Package</button>
      </div>
    `).join("");

    const reqTbody = document.getElementById("creator-slot-requests-tbody");
    const reqs = this.data.slotRequests || [];
    reqTbody.innerHTML = reqs.length ? reqs.map((r) => `
      <tr>
        <td><strong>${BT_UI.escapeHtml(r.PackageName)}</strong> (+${r.AdditionalSlots} slots)</td>
        <td>$${r.Amount} ${r.Currency}</td>
        <td>${BT_UI.escapeHtml(r.RequestStatus)}</td>
        <td>${BT_UI.escapeHtml(r.PaymentStatus)}</td>
        <td>${BT_UI.formatDate(r.ExpiresAt)}</td>
      </tr>
    `).join("") : `<tr><td colspan="5">No slot package requests yet.</td></tr>`;

    const featTbody = document.getElementById("creator-featured-requests-tbody");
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
  },

  bindForms() {
    // Populate category dropdowns
    const pCats = this.categories.filter((c) => c.CategoryType === "Premade" || c.CategoryType === "Both");
    const sCats = this.categories.filter((c) => c.CategoryType === "Service" || c.CategoryType === "Both");
    const pSel = document.getElementById("premade-category-select");
    const sSel = document.getElementById("service-category-select");
    if (pSel) pSel.innerHTML = pCats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");
    if (sSel) sSel.innerHTML = sCats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");

    // Pricing format dynamic fields
    const pricingSelect = document.getElementById("service-pricing-type");
    if (pricingSelect) {
      pricingSelect.addEventListener("change", () => {
        const val = pricingSelect.value;
        document.getElementById("pricing-starting-fields").style.display = val === "Starting From" ? "block" : "none";
        document.getElementById("pricing-fixed-fields").style.display = val === "Fixed Price" ? "block" : "none";
        document.getElementById("pricing-range-fields").style.display = val === "Price Range" ? "block" : "none";
      });
    }

    // Add Premade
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

    // Add Service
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

    // Edit Profile
    document.getElementById("creator-edit-profile-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const file = f.querySelector("[name='profileImage']").files[0];
      try {
        await BT_API.request("updateCreatorProfile", {
          creatorName: f.querySelector("[name='creatorName']").value.trim(),
          tagline: f.querySelector("[name='tagline']").value.trim(),
          bio: f.querySelector("[name='bio']").value.trim(),
          instagram: f.querySelector("[name='instagram']").value.trim(),
          website: f.querySelector("[name='website']").value.trim(),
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

    // Verification Request
    document.getElementById("verification-request-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await BT_API.request("submitVerificationRequest", {
          applicantDetails: f.querySelector("[name='applicantDetails']").value.trim(),
          portfolioUrl: f.querySelector("[name='portfolioUrl']").value.trim(),
          supportingLinks: f.querySelector("[name='supportingLinks']").value.trim(),
          explanation: f.querySelector("[name='explanation']").value.trim()
        });
        BT_UI.toast("Verification request submitted for Admin review.");
        await this.refresh();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });

    // Creator Password Change
    document.getElementById("creator-password-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await BT_API.request("changePassword", {
          currentPassword: e.target.querySelector("[name='currentPassword']").value,
          newPassword: e.target.querySelector("[name='newPassword']").value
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
    if (!confirm("Archive this premade? This releases 1 shared listing slot.")) return;
    try {
      await BT_API.request("deletePremade", { premadeId });
      BT_UI.toast("Premade archived and slot released.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  async deleteService(serviceId) {
    if (!confirm("Archive this service? This releases 1 shared listing slot.")) return;
    try {
      await BT_API.request("deleteService", { serviceId });
      BT_UI.toast("Service archived and slot released.");
      await this.refresh();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  },

  async requestSlotPackage(packageName) {
    try {
      await BT_API.request("requestAdditionalSlots", { packageName });
      BT_UI.toast("Your request has been received. Our team will send a PayPal invoice to your registered email within 24 hours. Your benefit will be activated within 24 hours after payment confirmation.");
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
