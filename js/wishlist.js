/**
 * Bookish Talents — Author Wishlist Management
 */
const BT_WISHLIST = {
  items: [],
  activeTab: "Premade",
  lastContainerId: "author-wishlist-grid",

  async load(containerId = "author-wishlist-grid") {
    this.lastContainerId = containerId;
    const container = document.getElementById(containerId);
    if (!container) return;
    try {
      const data = await BT_API.request("getWishlist", {});
      this.items = data.items || [];
      this.render(containerId);
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    }
  },

  setTab(tab, containerId = "author-wishlist-grid") {
    this.activeTab = tab;
    this.lastContainerId = containerId;
    this.render(containerId);
  },

  render(containerId = this.lastContainerId) {
    this.lastContainerId = containerId;
    const container = document.getElementById(containerId);
    if (!container) return;
    const filtered = this.items.filter((i) => i.ItemType === this.activeTab);

    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state"><h3>No saved ${BT_UI.escapeHtml(this.activeTab.toLowerCase())}s yet</h3><p>Explore the marketplace and click the heart icon to save your favourites.</p></div>`;
      return;
    }

    container.innerHTML = filtered.map((item) => {
      const link = item.ItemType === "Premade"
        ? `product.html?id=${encodeURIComponent(item.ItemID)}`
        : item.ItemType === "Service"
          ? `service.html?id=${encodeURIComponent(item.ItemID)}`
          : `creator-profile.html?id=${encodeURIComponent(item.ItemID)}`;

      const safeImg = BT_UI.escapeHtml(
        BT_UI.safeUrl(item.ImageURL, "https://placehold.co/500x380/E4D3FF/292929?text=Saved+Item")
      );
      const unavailable = item.IsUnavailable ? `<span class="sticker-tag sticker-charcoal">Unavailable / Archived</span>` : "";

      return `
        <article class="listing-card">
          <div class="listing-card-media">
            <a href="${link}">
              <img src="${safeImg}" alt="${BT_UI.escapeHtml(item.Title || 'Saved Item')}" loading="lazy" />
            </a>
          </div>
          <div class="listing-card-body">
            ${unavailable}
            <h3 class="listing-card-title"><a href="${link}">${BT_UI.escapeHtml(item.Title || item.ItemID)}</a></h3>
            <p class="listing-card-meta">${BT_UI.escapeHtml(item.CreatorName || "")}</p>
            <div class="listing-card-footer">
              <a href="${link}" class="btn btn-sm btn-lime">Open</a>
              <button type="button" class="btn btn-sm btn-white js-remove-wish-btn"
                data-wish-type="${BT_UI.escapeHtml(item.ItemType)}"
                data-wish-id="${BT_UI.escapeHtml(item.ItemID)}">Remove</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    container.querySelectorAll(".js-remove-wish-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.remove(btn.dataset.wishType, btn.dataset.wishId, containerId);
      });
    });
  },

  async remove(itemType, itemId, containerId = this.lastContainerId) {
    try {
      await BT_API.request("removeWishlistItem", { itemType, itemId });
      this.items = this.items.filter((i) => !(i.ItemType === itemType && i.ItemID === itemId));
      this.render(containerId);
      BT_UI.toast("Removed from wishlist.");
    } catch (err) {
      BT_UI.toast(err.message);
    }
  }
};
