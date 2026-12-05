/**
 * Bookish Talents — Service Detail Page (service.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const id = BT_UI.getQueryParam("id");
  const container = document.getElementById("service-detail-container");
  if (!container) return;

  if (!id) {
    container.innerHTML = `<div class="empty-state"><h2>Service not found</h2><a href="services.html" class="btn btn-pink">Back to Services</a></div>`;
    return;
  }

  try {
    const session = BT_API.getSession();
    const data = await BT_API.request("getServiceDetails", { serviceId: id });
    const item = data.service;
    const addons = (data.addons || []).filter((a) => String(a.Active).toLowerCase() !== "false");
    const rawImages = [item.Image1, item.Image2, item.Image3, item.Image4, item.Image5].filter(Boolean);
    const images = rawImages.map((u) => BT_UI.safeUrl(u, "https://placehold.co/800x600/C8F0EF/292929?text=Bookish+Service"));
    const mainImg = images[0] || "https://placehold.co/800x600/C8F0EF/292929?text=Bookish+Service";
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";
    const creatorTier = item.CreatorMembershipTier || item.MembershipTier || "";

    container.innerHTML = `
      <div class="detail-grid">
        <div>
          <div class="gallery-main">
            <img id="main-service-img" src="${BT_UI.escapeHtml(mainImg)}" alt="${BT_UI.escapeHtml(item.Title)}" />
          </div>
          <div class="gallery-thumbs">
            ${images.map((src, idx) => `<img src="${BT_UI.escapeHtml(src)}" alt="Sample ${idx + 1}" style="cursor:pointer;" />`).join("")}
          </div>
        </div>
        <div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.85rem;">
            ${isFeatured ? `<span class="sticker-tag">Featured</span>` : ""}
            <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(item.Category)}</span>
          </div>

          <h1>${BT_UI.escapeHtml(item.Title)}</h1>
          <p style="font-size:1.05rem; display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <span>Offered by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${BT_UI.escapeHtml(item.CreatorName)}</strong></a></span>
            ${creatorTier ? `<span class="tier-badge tier-${BT_UI.escapeHtml(String(creatorTier).toLowerCase())}">${BT_UI.escapeHtml(creatorTier)} Creator</span>` : ""}
            ${BT_UI.verifiedBadge(item.CreatorVerified)}
          </p>

          <div style="background:var(--color-lavender); border:2px solid var(--color-charcoal); border-radius:var(--radius-md); padding:1.1rem; margin:1.25rem 0;">
            <div style="font-size:0.8rem; font-weight:700; text-transform:uppercase;">Pricing (${BT_UI.escapeHtml(item.PricingType)})</div>
            <div style="font-family:var(--font-serif); font-size:2rem;">${BT_UI.formatServicePrice(item)}</div>
            ${item.PricingDescription ? `<p style="margin:0.4rem 0 0; font-size:0.92rem;">${BT_UI.escapeHtml(item.PricingDescription)}</p>` : ""}
          </div>

          <h3>About This Service</h3>
          <div style="margin-bottom:1.25rem; white-space:pre-line;">${BT_UI.escapeHtml(item.Description)}</div>

          ${item.WhatsIncluded ? `
            <h3>What's Included &amp; Delivery Info</h3>
            <div style="background:var(--color-warm-white); border:2px solid var(--color-charcoal); border-radius:var(--radius-md); padding:1rem; margin-bottom:1.25rem; white-space:pre-line;">
              ${BT_UI.escapeHtml(item.WhatsIncluded)}
            </div>
          ` : ""}

          ${addons.length ? `
            <h3>Optional Add-Ons</h3>
            <div style="display:flex; flex-direction:column; gap:0.65rem; margin-bottom:1.5rem;">
              ${addons.map((a) => `
                <div style="border:2px solid var(--color-charcoal); border-radius:var(--radius-sm); padding:0.8rem 1rem; display:flex; justify-content:space-between; align-items:center; gap:1rem; background:var(--color-warm-white);">
                  <div>
                    <strong>${BT_UI.escapeHtml(a.AddonName)}</strong>
                    ${a.Description ? `<div style="font-size:0.85rem; color:var(--color-charcoal-soft);">${BT_UI.escapeHtml(a.Description)}</div>` : ""}
                  </div>
                  <span class="sticker-tag sticker-lime">+$${Number(a.Price || 0).toFixed(0)}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}

          <div style="display:flex; flex-wrap:wrap; gap:0.85rem; margin-top:1.5rem;">
            ${(!session || session.role === "Author")
              ? `<button type="button" id="message-service-creator-btn" class="btn btn-pink">Message the Creator</button>`
              : `<a href="creator-dashboard.html#messages" class="btn btn-white">Open Creator Inbox</a>`}
            <button type="button" class="btn btn-white wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.8rem 1.4rem;"
              data-wish-type="Service" data-wish-id="${BT_UI.escapeHtml(item.ServiceID)}" data-wish-creator="${BT_UI.escapeHtml(item.CreatorID)}">&#9829; Save to Wishlist</button>
          </div>
        </div>
      </div>
    `;

    const mainServiceImg = document.getElementById("main-service-img");
    if (mainServiceImg) {
      container.querySelectorAll(".gallery-thumbs img").forEach((thumb) => {
        thumb.addEventListener("click", () => {
          mainServiceImg.src = thumb.src;
        });
      });
    }

    BT_UI.bindWishlistButtons(container);

    const msgBtn = document.getElementById("message-service-creator-btn");
    if (msgBtn) {
      msgBtn.addEventListener("click", () => {
        if (!session) {
          const ret = encodeURIComponent(window.location.href);
          window.location.href = `login.html?redirect=${ret}`;
          return;
        }
        BT_MESSAGING.openStartModal({
          creatorId: item.CreatorID,
          creatorName: item.CreatorName,
          relatedItemType: "Service",
          relatedItemId: item.ServiceID,
          relatedTitle: item.Title
        });
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Unable to load service</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
  }
});
