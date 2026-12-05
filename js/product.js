/**
 * Bookish Talents — Premade Detail Page (product.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const id = BT_UI.getQueryParam("id");
  const container = document.getElementById("product-detail-container");
  if (!container) return;

  if (!id) {
    container.innerHTML = `<div class="empty-state"><h2>Premade not found</h2><a href="browse.html" class="btn btn-pink">Back to Premades</a></div>`;
    return;
  }

  try {
    const session = BT_API.getSession();
    const data = await BT_API.request("getPremadeDetails", { premadeId: id });
    const item = data.premade;
    const rawImages = [item.Image1, item.Image2, item.Image3, item.Image4, item.Image5].filter(Boolean);
    const images = rawImages.map((u) => BT_UI.safeUrl(u, "https://placehold.co/800x600/E4D3FF/292929?text=Premade+Artwork"));
    const mainImg = images[0] || "https://placehold.co/800x600/E4D3FF/292929?text=Premade+Artwork";
    const avail = item.Availability || "Available";
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";
    const creatorTier = item.CreatorMembershipTier || item.MembershipTier || "";

    let availNotice = "";
    if (avail === "On Hold") {
      availNotice = `<p style="background:var(--color-pink); padding:0.75rem 1rem; border:2px solid var(--color-charcoal); border-radius:var(--radius-sm); font-weight:600;">This premade is currently On Hold. You can still message the creator to enquire if it becomes available.</p>`;
    } else if (avail === "Sold") {
      availNotice = `<p style="background:var(--color-charcoal); color:var(--color-warm-white); padding:0.75rem 1rem; border-radius:var(--radius-sm); font-weight:600;">This premade has been Sold. You may message the creator for similar custom enquiries.</p>`;
    }

    container.innerHTML = `
      <div class="detail-grid">
        <div>
          <div class="gallery-main">
            <img id="main-gallery-img" src="${BT_UI.escapeHtml(mainImg)}" alt="${BT_UI.escapeHtml(item.Title)}" />
          </div>
          <div class="gallery-thumbs">
            ${images.map((src, idx) => `<img src="${BT_UI.escapeHtml(src)}" alt="Preview ${idx + 1}" style="cursor:pointer;" />`).join("")}
          </div>
        </div>
        <div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.85rem;">
            ${isFeatured ? `<span class="sticker-tag">Featured</span>` : ""}
            <span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(item.Category)}</span>
            ${item.Genre ? `<span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(item.Genre)}</span>` : ""}
            ${BT_UI.artOriginTag(item)}
            <span class="sticker-tag ${avail === 'Sold' ? 'sticker-charcoal' : 'sticker-pink'}">${BT_UI.escapeHtml(avail)}</span>
          </div>

          <h1>${BT_UI.escapeHtml(item.Title)}</h1>
          <p style="font-size:1.05rem; display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <span>Created by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${BT_UI.escapeHtml(item.CreatorName)}</strong></a></span>
            ${creatorTier ? `<span class="tier-badge tier-${BT_UI.escapeHtml(String(creatorTier).toLowerCase())}">${BT_UI.escapeHtml(creatorTier)} Creator</span>` : ""}
            ${BT_UI.verifiedBadge(item.CreatorVerified)}
          </p>

          <div style="font-family:var(--font-serif); font-size:2.4rem; margin:1rem 0;">
            $${Number(item.Price || 0).toFixed(0)} <span style="font-family:var(--font-sans); font-size:0.9rem; font-weight:600;">USD</span>
          </div>

          ${availNotice}

          <div style="margin:1.25rem 0; white-space:pre-line;">${BT_UI.escapeHtml(item.Description)}</div>

          ${item.Keywords ? `<p style="font-size:0.88rem; color:var(--color-charcoal-soft);"><strong>Keywords:</strong> ${BT_UI.escapeHtml(item.Keywords)}</p>` : ""}

          <div style="display:flex; flex-wrap:wrap; gap:0.85rem; margin-top:1.75rem;">
            ${(!session || session.role === "Author")
              ? `<button type="button" id="message-creator-btn" class="btn btn-pink">Message the Creator</button>`
              : `<a href="creator-dashboard.html#messages" class="btn btn-white">Open Creator Inbox</a>`}
            <button type="button" class="btn btn-white wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.8rem 1.4rem;"
              data-wish-type="Premade" data-wish-id="${BT_UI.escapeHtml(item.ID)}" data-wish-creator="${BT_UI.escapeHtml(item.CreatorID)}">&#9829; Save to Wishlist</button>
          </div>
        </div>
      </div>
    `;

    const mainGalleryImg = document.getElementById("main-gallery-img");
    if (mainGalleryImg) {
      container.querySelectorAll(".gallery-thumbs img").forEach((thumb) => {
        thumb.addEventListener("click", () => {
          mainGalleryImg.src = thumb.src;
        });
      });
    }

    BT_UI.bindWishlistButtons(container);

    const msgBtn = document.getElementById("message-creator-btn");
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
          relatedItemType: "Premade",
          relatedItemId: item.ID,
          relatedTitle: item.Title
        });
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Unable to load premade</h2><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
  }
});
