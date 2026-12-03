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

  try {
    const data = await BT_API.request("getCreatorProfile", { creatorId: id });
    const c = data.creator;
    const premades = data.premades || [];
    const services = data.services || [];

    container.innerHTML = `
      <div style="background:var(--color-lavender); border:2.5px solid var(--color-charcoal); border-radius:var(--radius-lg); padding:2.25rem; box-shadow:var(--shadow-sticker); display:grid; grid-template-columns:180px 1fr; gap:2rem; align-items:center; margin-bottom:2.5rem;">
        <img src="${BT_UI.escapeHtml(c.ProfileImage || 'https://placehold.co/360x360/FFB9D5/292929?text=Creator')}" alt="${BT_UI.escapeHtml(c.CreatorName)}"
          style="width:180px; height:180px; border-radius:50%; border:2.5px solid var(--color-charcoal); object-fit:cover; background:var(--color-warm-white);" />
        <div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.5rem;">
            <span class="sticker-tag sticker-aqua">Commissions: ${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
            ${BT_UI.verifiedBadge(c.IsVerified)}
          </div>
          <h1 style="margin-bottom:0.25rem;">${BT_UI.escapeHtml(c.CreatorName)}</h1>
          <p style="font-size:1.1rem; font-weight:600; margin-bottom:0.75rem;">${BT_UI.escapeHtml(c.Tagline || "")}</p>
          <p style="max-width:740px;">${BT_UI.escapeHtml(c.Bio || "")}</p>

          <div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:0.9rem; margin:1rem 0;">
            ${c.Instagram ? `<a href="${BT_UI.escapeHtml(c.Instagram)}" target="_blank" rel="noopener"><strong>Instagram &nearr;</strong></a>` : ""}
            ${c.Website ? `<a href="${BT_UI.escapeHtml(c.Website)}" target="_blank" rel="noopener"><strong>Website &nearr;</strong></a>` : ""}
            ${c.PublicEmail ? `<span><strong>Email:</strong> ${BT_UI.escapeHtml(c.PublicEmail)}</span>` : ""}
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:0.85rem; margin-top:1.25rem;">
            <button type="button" id="profile-msg-btn" class="btn btn-pink">Message Creator</button>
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

    document.getElementById("profile-msg-btn").addEventListener("click", () => {
      BT_MESSAGING.openStartModal({
        creatorId: c.CreatorID,
        creatorName: c.CreatorName,
        relatedItemType: "Creator",
        relatedItemId: c.CreatorID,
        relatedTitle: `Profile enquiry for ${c.CreatorName}`
      });
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Unable to load creator profile</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
  }
});
