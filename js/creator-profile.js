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
        <div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:0.9rem; margin:1rem 0;">
          ${igHref ? `<a href="${BT_UI.escapeHtml(igHref)}" target="_blank" rel="noopener noreferrer"><strong>Instagram &nearr;</strong></a>` : ""}
          ${webHref ? `<a href="${BT_UI.escapeHtml(webHref)}" target="_blank" rel="noopener noreferrer"><strong>Website &nearr;</strong></a>` : ""}
          ${c.PublicEmail ? `<span><strong>Email:</strong> ${BT_UI.escapeHtml(c.PublicEmail)}</span>` : ""}
        </div>
      `;
    } else if (linksLocked) {
      const ctaHref = !session ? "login.html" : (session.role === "Author" ? "author-dashboard.html" : "pricing.html");
      const ctaLabel = !session ? "Log in / Upgrade to Pro Author" : (session.role === "Author" ? "Upgrade to Pro Author" : "View Membership Plans");
      externalLinksHtml = `
        <div style="background:rgba(255,253,247,0.8); border:1.5px solid var(--color-charcoal); border-radius:var(--radius-sm); padding:0.65rem 0.9rem; font-size:0.88rem; margin:1rem 0; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem;">
          <span>External social &amp; website links for <strong>${BT_UI.escapeHtml(tier)} Creators</strong> are visible to <strong>Pro Authors</strong> (Master Creator links are visible to all authors).</span>
          <a href="${ctaHref}" class="btn btn-sm btn-lime">${ctaLabel}</a>
        </div>
      `;
    }

    const canMessageAsAuthor = !session || session.role === "Author";
    const profileImg = BT_UI.safeUrl(c.ProfileImage, "https://placehold.co/360x360/FFB9D5/292929?text=Creator");

    container.innerHTML = `
      <div style="background:var(--color-lavender); border:2.5px solid var(--color-charcoal); border-radius:var(--radius-lg); padding:2.25rem; box-shadow:var(--shadow-sticker); display:grid; grid-template-columns:180px 1fr; gap:2rem; align-items:center; margin-bottom:2.5rem;">
        <img src="${BT_UI.escapeHtml(profileImg)}" alt="${BT_UI.escapeHtml(c.CreatorName)}"
          style="width:180px; height:180px; border-radius:50%; border:2.5px solid var(--color-charcoal); object-fit:cover; background:var(--color-warm-white);" />
        <div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.5rem;">
            <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)} Creator</span>
            <span class="sticker-tag sticker-aqua">Commissions: ${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
            ${BT_UI.verifiedBadge(c.IsVerified)}
          </div>
          <h1 style="margin-bottom:0.25rem;">${BT_UI.escapeHtml(c.CreatorName)}</h1>
          <p style="font-size:1.1rem; font-weight:600; margin-bottom:0.75rem;">${BT_UI.escapeHtml(c.Tagline || "")}</p>
          <p style="max-width:740px;">${BT_UI.escapeHtml(c.Bio || "")}</p>

          ${externalLinksHtml}

          <div style="display:flex; flex-wrap:wrap; gap:0.85rem; margin-top:1.25rem;">
            ${canMessageAsAuthor
              ? `<button type="button" id="profile-msg-btn" class="btn btn-pink">Message Creator</button>`
              : `<a href="creator-dashboard.html#messages" class="btn btn-white">Open Creator Inbox</a>`}
            <button type="button" class="btn btn-white wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.8rem 1.4rem;"
              data-wish-type="Creator" data-wish-id="${BT_UI.escapeHtml(c.CreatorID)}" data-wish-creator="${BT_UI.escapeHtml(c.CreatorID)}">&#9829; Save Creator</button>
          </div>
        </div>
      </div>

      <div style="display:flex; gap:0.75rem; margin-bottom:1.75rem;">
        <button type="button" class="btn btn-lime" id="tab-premades-btn">Premades (${premades.length})</button>
        <button type="button" class="btn btn-white" id="tab-services-btn">Services (${services.length})</button>
      </div>

      <div id="profile-premades-tab" class="cards-grid">
        ${premades.length ? premades.map((p) => BT_UI.renderPremadeCard(p)).join("") : `<div class="empty-state"><p>No active premades listed yet.</p></div>`}
      </div>

      <div id="profile-services-tab" class="cards-grid" style="display:none;">
        ${services.length ? services.map((s) => BT_UI.renderServiceCard(s)).join("") : `<div class="empty-state"><p>No active services listed yet.</p></div>`}
      </div>
    `;

    BT_UI.bindWishlistButtons(container);

    const pBtn = document.getElementById("tab-premades-btn");
    const sBtn = document.getElementById("tab-services-btn");
    const pTab = document.getElementById("profile-premades-tab");
    const sTab = document.getElementById("profile-services-tab");

    pBtn.addEventListener("click", () => {
      pTab.style.display = "grid";
      sTab.style.display = "none";
      pBtn.className = "btn btn-lime";
      sBtn.className = "btn btn-white";
    });
    sBtn.addEventListener("click", () => {
      pTab.style.display = "none";
      sTab.style.display = "grid";
      sBtn.className = "btn btn-lime";
      pBtn.className = "btn btn-white";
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
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Unable to load creator profile</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
  }
});
