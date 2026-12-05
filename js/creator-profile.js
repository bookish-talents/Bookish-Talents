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
          <div style="display:flex; gap:0.75rem; margin-bottom:1.5rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-lime" id="tab-premades-btn">Premades (${premades.length})</button>
            <button type="button" class="btn btn-white" id="tab-services-btn">Services (${services.length})</button>
          </div>

          <div id="profile-premades-tab" class="cards-grid">
            ${premades.length ? premades.map((p) => BT_UI.renderPremadeCard(p)).join("") : `<div class="empty-state"><p>No active premades listed yet.</p></div>`}
          </div>

          <div id="profile-services-tab" class="cards-grid" style="display:none;">
            ${services.length ? services.map((s) => BT_UI.renderServiceCard(s)).join("") : `<div class="empty-state"><p>No active services listed yet.</p></div>`}
          </div>
        </div>
      </div>
    `;

    BT_UI.bindWishlistButtons(container);

    const pBtn = document.getElementById("tab-premades-btn");
    const sBtn = document.getElementById("tab-services-btn");
    const pTab = document.getElementById("profile-premades-tab");
    const sTab = document.getElementById("profile-services-tab");

    function switchTab(activeTab) {
      const showPremades = activeTab === "premades";
      pTab.style.display = showPremades ? "grid" : "none";
      sTab.style.display = showPremades ? "none" : "grid";

      pBtn.className = showPremades ? "btn btn-lime" : "btn btn-white";
      sBtn.className = showPremades ? "btn btn-white" : "btn btn-lime";

      [pBtn, sBtn].forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("is-loading");
        btn.removeAttribute("aria-busy");
        delete btn.dataset.btOrigHtml;
        delete btn.dataset.btOrigDisabled;
      });
    }

    pBtn.addEventListener("click", () => switchTab("premades"));
    sBtn.addEventListener("click", () => switchTab("services"));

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
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Unable to load creator profile</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
  }
});
