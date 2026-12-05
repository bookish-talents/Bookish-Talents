/**
 * Bookish Talents — Public Creator Profile (creator-profile.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const id = BT_UI.getQueryParam("id");
  const container = document.getElementById("creator-profile-container");
  if (!id) {
    container.innerHTML = `<div class="empty-state"><h2>Creator not found</h2><a href="creators.html" class="btn btn-pink">Back to Directory</a></div>`;
    return;
  }

  function normalizeExternalUrl(raw) {
    const val = String(raw || "").trim();
    if (!val || /^(javascript|data|vbscript):/i.test(val)) return "";
    if (/^https?:\/\//i.test(val)) return val;
    return `https://${val.replace(/^@/, "")}`;
  }

  let currentTab = "premades";

  async function loadAndRender() {
    try {
      const session = BT_API.getSession();
      const data = await BT_API.request("getCreatorProfile", { creatorId: id });
      const c = data.creator;
      const tier = c.MembershipTier || "Free";
      const isSelfProfile = Boolean(session && session.role === "Creator" && session.creatorId === c.CreatorID);
      const canSendMessage = !session || session.role === "Author" || (session.role === "Creator" && !isSelfProfile);

      const premades = (data.premades || []).map((p) =>
        Object.assign({ CreatorMembershipTier: tier }, p)
      );
      const services = (data.services || []).map((s) =>
        Object.assign({ CreatorMembershipTier: tier }, s)
      );

      const hasExternalLinks = Boolean(c.Instagram || c.Website || c.PublicEmail);
      const linksLocked = Boolean(c.ExternalLinksLocked);

      let externalLinksHtml = "";
      if (hasExternalLinks) {
        const igHref = c.Instagram ? normalizeExternalUrl(c.Instagram) : "";
        const webHref = c.Website ? normalizeExternalUrl(c.Website) : "";
        externalLinksHtml = `
          <div style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.9rem; margin:1rem 0;">
            ${igHref ? `<a href="${BT_UI.escapeHtml(igHref)}" target="_blank" rel="noopener noreferrer"><strong>Instagram &nearr;</strong></a>` : ""}
            ${webHref ? `<a href="${BT_UI.escapeHtml(webHref)}" target="_blank" rel="noopener noreferrer"><strong>Website &nearr;</strong></a>` : ""}
            ${c.PublicEmail ? `<span><strong>Email:</strong> ${BT_UI.escapeHtml(c.PublicEmail)}</span>` : ""}
          </div>
        `;
      } else if (linksLocked) {
        const ctaHref = !session ? "login.html" : (session.role === "Author" ? "author-dashboard.html" : "pricing.html");
        const ctaLabel = !session ? "Log in / Upgrade to Pro Author" : (session.role === "Author" ? "Upgrade to Pro Author" : "View Membership Plans");
        externalLinksHtml = `
          <div style="background:rgba(255,253,247,0.85); border:1.5px solid var(--color-charcoal); border-radius:var(--radius-sm); padding:0.75rem 0.85rem; font-size:0.85rem; margin:1rem 0; display:flex; flex-direction:column; gap:0.6rem;">
            <span>External social &amp; website links for <strong>${BT_UI.escapeHtml(tier)} Creators</strong> are visible to <strong>Pro Authors</strong> (Master Creator links are visible to all authors).</span>
            <a href="${ctaHref}" class="btn btn-sm btn-lime" style="align-self:flex-start;">${ctaLabel}</a>
          </div>
        `;
      }

      const editIconHtml = isSelfProfile
        ? `
          <a href="creator-dashboard.html#profile" class="creator-profile-edit-btn" title="Edit Profile" aria-label="Edit Profile">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
            </svg>
          </a>
        `
        : "";

      const actionButtonsHtml = `
        <div style="display:flex; flex-wrap:wrap; gap:0.65rem; margin-top:1.15rem;">
          ${canSendMessage ? `<button type="button" id="profile-msg-btn" class="btn btn-sm btn-pink">Message Creator</button>` : ""}
          <button type="button" class="btn btn-sm btn-white wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.55rem 1rem;"
            data-wish-type="Creator" data-wish-id="${BT_UI.escapeHtml(c.CreatorID)}" data-wish-creator="${BT_UI.escapeHtml(c.CreatorID)}">&#9829; Save Creator</button>
        </div>
      `;

      const profileImg = BT_UI.safeUrl(c.ProfileImage, "https://placehold.co/360x360/FFB9D5/292929?text=Creator");

      function renderEmptyListingCard(kind) {
        const isPremadeKind = kind === "premades";
        const noun = isPremadeKind ? "premade" : "service";
        if (isSelfProfile) {
          const modalId = isPremadeKind ? "add-premade-modal" : "add-service-modal";
          return `
            <button type="button" class="empty-state" data-open-modal="${modalId}" style="width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0.45rem; background:rgba(41,41,41,0.04); border-style:dashed; cursor:pointer; font-family:inherit; color:inherit;">
              <span style="font-size:1.75rem; font-weight:700; line-height:1;">+</span>
              <strong>Add your first ${noun}</strong>
            </button>
          `;
        }
        return `<div class="empty-state"><p>No active ${noun}s listed yet.</p></div>`;
      }

      const rightAddBtnHtml = isSelfProfile
        ? `<button type="button" id="profile-add-listing-btn" class="btn btn-sm ${currentTab === "premades" ? "btn-pink" : "btn-lime"}" style="margin-left:auto;">${currentTab === "premades" ? "+ Add new premade" : "+ Add new service"}</button>`
        : "";

      container.innerHTML = `
        <div class="creator-profile-split">
          <aside class="creator-profile-card">
            ${editIconHtml}
            <div style="display:flex; flex-direction:column; align-items:center; text-align:center; margin-bottom:1rem;">
              <img src="${BT_UI.escapeHtml(profileImg)}" alt="${BT_UI.escapeHtml(c.CreatorName)}"
                style="width:140px; height:140px; border-radius:50%; border:2.5px solid var(--color-charcoal); object-fit:cover; background:var(--color-warm-white); margin-bottom:0.85rem;" />
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap; justify-content:center;">
                <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)} Creator</span>
                <span class="sticker-tag sticker-aqua">Commissions: ${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
                ${BT_UI.verifiedBadge(c.IsVerified)}
              </div>
            </div>

            <h1 style="font-size:1.75rem; margin-bottom:0.3rem; text-align:center;">${BT_UI.escapeHtml(c.CreatorName)}</h1>
            ${c.Tagline ? `<p style="font-size:0.98rem; font-weight:700; margin-bottom:0.65rem; text-align:center;">${BT_UI.escapeHtml(c.Tagline)}</p>` : ""}
            ${c.Bio ? `<p style="font-size:0.92rem; line-height:1.55; margin-bottom:0.75rem; white-space:pre-line;">${BT_UI.escapeHtml(c.Bio)}</p>` : ""}

            ${externalLinksHtml}
            ${actionButtonsHtml}
          </aside>

          <div class="creator-profile-main">
            <div style="display:flex; gap:0.75rem; margin-bottom:1.5rem; flex-wrap:wrap; align-items:center;">
              <button type="button" class="${currentTab === "premades" ? "btn btn-lime" : "btn btn-white"}" id="tab-premades-btn">Premades (${premades.length})</button>
              <button type="button" class="${currentTab === "services" ? "btn btn-lime" : "btn btn-white"}" id="tab-services-btn">Services (${services.length})</button>
              ${rightAddBtnHtml}
            </div>

            <div id="profile-premades-tab" class="cards-grid" style="display:${currentTab === "premades" ? "grid" : "none"};">
              ${premades.length ? premades.map((p) => BT_UI.renderPremadeCard(p)).join("") : renderEmptyListingCard("premades")}
            </div>

            <div id="profile-services-tab" class="cards-grid" style="display:${currentTab === "services" ? "grid" : "none"};">
              ${services.length ? services.map((s) => BT_UI.renderServiceCard(s)).join("") : renderEmptyListingCard("services")}
            </div>
          </div>
        </div>
      `;

      BT_UI.bindWishlistButtons(container);

      const pBtn = document.getElementById("tab-premades-btn");
      const sBtn = document.getElementById("tab-services-btn");
      const pTab = document.getElementById("profile-premades-tab");
      const sTab = document.getElementById("profile-services-tab");
      const addBtn = document.getElementById("profile-add-listing-btn");

      function switchTab(activeTab) {
        currentTab = activeTab;
        const showPremades = activeTab === "premades";
        pTab.style.display = showPremades ? "grid" : "none";
        sTab.style.display = showPremades ? "none" : "grid";

        pBtn.className = showPremades ? "btn btn-lime" : "btn btn-white";
        sBtn.className = showPremades ? "btn btn-white" : "btn btn-lime";

        if (addBtn) {
          addBtn.textContent = showPremades ? "+ Add new premade" : "+ Add new service";
          addBtn.className = `btn btn-sm ${showPremades ? "btn-pink" : "btn-lime"}`;
        }

        [pBtn, sBtn, addBtn].filter(Boolean).forEach((btn) => {
          btn.disabled = false;
          btn.classList.remove("is-loading");
          btn.removeAttribute("aria-busy");
          delete btn.dataset.btOrigHtml;
          delete btn.dataset.btOrigDisabled;
        });
      }

      pBtn.addEventListener("click", () => switchTab("premades"));
      sBtn.addEventListener("click", () => switchTab("services"));

      if (addBtn) {
        addBtn.addEventListener("click", () => {
          const modalId = currentTab === "premades" ? "add-premade-modal" : "add-service-modal";
          const modal = document.getElementById(modalId);
          if (modal) modal.classList.add("open");
        });
      }

      container.querySelectorAll("[data-open-modal]").forEach((el) => {
        el.addEventListener("click", () => {
          const modal = document.getElementById(el.dataset.openModal);
          if (modal) modal.classList.add("open");
        });
      });

      const msgBtn = document.getElementById("profile-msg-btn");
      if (msgBtn) {
        msgBtn.addEventListener("click", () => {
          if (!session) {
            const ret = encodeURIComponent(window.location.href);
            window.location.href = `login.html?redirect=${ret}`;
            return;
          }
          BT_MESSAGING.openStartModal({
            creatorId: c.CreatorID,
            creatorName: c.CreatorName,
            relatedItemType: "Creator",
            relatedItemId: c.CreatorID,
            relatedTitle: `Profile enquiry for ${c.CreatorName}`
          });
        });
      }

      if (isSelfProfile) {
        await bindSelfProfileModals();
      }
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><h2>Unable to load creator profile</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    }
  }

  let modalsInitialized = false;
  async function bindSelfProfileModals() {
    if (modalsInitialized) return;
    modalsInitialized = true;

    try {
      const catsData = await BT_API.request("getCategories", {});
      const categories = catsData.categories || [];
      const pCats = categories.filter((cat) => cat.CategoryType === "Premade" || cat.CategoryType === "Both");
      const sCats = categories.filter((cat) => cat.CategoryType === "Service" || cat.CategoryType === "Both");

      const pSel = document.getElementById("premade-category-select");
      const sSel = document.getElementById("service-category-select");
      if (pSel) {
        pSel.innerHTML = pCats.map((cat) => `<option value="${BT_UI.escapeHtml(cat.CategoryName)}">${BT_UI.escapeHtml(cat.CategoryName)}</option>`).join("");
      }
      if (sSel) {
        sSel.innerHTML = sCats.map((cat) => `<option value="${BT_UI.escapeHtml(cat.CategoryName)}">${BT_UI.escapeHtml(cat.CategoryName)}</option>`).join("");
      }
    } catch (e) {}

    const premadeModal = document.getElementById("add-premade-modal");
    const serviceModal = document.getElementById("add-service-modal");
    const closePremadeBtn = document.getElementById("close-profile-premade-modal");
    const closeServiceBtn = document.getElementById("close-profile-service-modal");

    if (closePremadeBtn && premadeModal) {
      closePremadeBtn.addEventListener("click", () => premadeModal.classList.remove("open"));
    }
    if (closeServiceBtn && serviceModal) {
      closeServiceBtn.addEventListener("click", () => serviceModal.classList.remove("open"));
    }

    const pricingSelect = document.getElementById("service-pricing-type");
    if (pricingSelect) {
      pricingSelect.addEventListener("change", () => {
        const val = pricingSelect.value;
        document.getElementById("pricing-starting-fields").style.display = val === "Starting From" ? "block" : "none";
        document.getElementById("pricing-fixed-fields").style.display = val === "Fixed Price" ? "block" : "none";
        document.getElementById("pricing-range-fields").style.display = val === "Price Range" ? "block" : "none";
      });
    }

    const premadeForm = document.getElementById("profile-add-premade-form");
    if (premadeForm) {
      premadeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const files = [...f.querySelector("[name='images']").files].slice(0, 5);
        try {
          const encodedImages = await Promise.all(files.map((file) => BT_UI.fileToBase64(file)));
          const payload = {
            title: f.querySelector("[name='title']").value.trim(),
            category: f.querySelector("[name='category']").value,
            genre: f.querySelector("[name='genre']").value.trim(),
            artOrigin: f.querySelector("[name='artOrigin']").value,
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
          if (premadeModal) premadeModal.classList.remove("open");
          currentTab = "premades";
          BT_UI.toast("Premade submitted for Admin approval!");
          await loadAndRender();
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    }

    const serviceForm = document.getElementById("profile-add-service-form");
    if (serviceForm) {
      serviceForm.addEventListener("submit", async (e) => {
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
          if (serviceModal) serviceModal.classList.remove("open");
          currentTab = "services";
          BT_UI.toast("Service submitted for Admin approval!");
          await loadAndRender();
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    }
  }

  await loadAndRender();
});
