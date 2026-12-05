/**
 * Bookish Talents — Logged-In Community Feed Controller
 */
const BT_FEED = {
  entries: [],
  filter: "All",
  pageSize: 10,
  visibleCount: 10,

  async init() {
    const feedContainer = document.getElementById("community-feed-list");
    if (!feedContainer) return;

    document.querySelectorAll("[data-feed-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-feed-filter]").forEach((b) => {
          b.classList.remove("btn-lime");
          b.classList.add("btn-white");
        });
        btn.classList.remove("btn-white");
        btn.classList.add("btn-lime");
        this.filter = btn.dataset.feedFilter;
        this.visibleCount = this.pageSize;
        this.render();
      });
    });

    const loadMoreBtn = document.getElementById("feed-load-more");
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        this.visibleCount += this.pageSize;
        this.render();
      });
    }

    try {
      const data = await BT_API.request("getActivityFeed", {});
      this.entries = data.entries || [];
      this.render();
    } catch (err) {
      feedContainer.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    }
  },

  matchesFilter(entry) {
    if (this.filter === "All") return true;
    if (this.filter === "Premades") return entry.ItemType === "Premade" || entry.ActivityType === "NEW_PREMADE" || entry.ActivityType === "PREMADE_SOLD";
    if (this.filter === "Services") return entry.ItemType === "Service" || entry.ActivityType === "NEW_SERVICE";
    if (this.filter === "Creators") return entry.ItemType === "Creator" || entry.ActivityType === "NEW_CREATOR" || entry.ActivityType === "CREATOR_VERIFIED";
    if (this.filter === "Updates") return entry.ActivityType === "FEATURED_LISTING" || entry.ActivityType === "COMMUNITY_UPDATE";
    return true;
  },

  getLink(entry) {
    if (entry.ItemType === "Premade") return `product.html?id=${encodeURIComponent(entry.ItemID)}`;
    if (entry.ItemType === "Service") return `service.html?id=${encodeURIComponent(entry.ItemID)}`;
    return `creator-profile.html?id=${encodeURIComponent(entry.CreatorID)}`;
  },

  render() {
    const container = document.getElementById("community-feed-list");
    const loadMoreBtn = document.getElementById("feed-load-more");
    const filtered = this.entries.filter((e) => this.matchesFilter(e));
    const slice = filtered.slice(0, this.visibleCount);

    if (!slice.length) {
      container.innerHTML = `<div class="empty-state"><h3>No community updates yet</h3><p>Check back soon for new premades, services, and creators.</p></div>`;
      if (loadMoreBtn) loadMoreBtn.style.display = "none";
      return;
    }

    container.innerHTML = slice.map((entry) => {
      const img = BT_UI.escapeHtml(entry.ImageURL || "https://placehold.co/260x260/E4D3FF/292929?text=Bookish+Talents");
      const link = this.getLink(entry);
      const badgeLabel = String(entry.ActivityType || "").replace(/_/g, " ");
      const canSave = entry.ItemType === "Premade" || entry.ItemType === "Service";

      return `
        <article class="feed-card">
          <a href="${link}">
            <img class="feed-thumb" src="${img}" alt="${BT_UI.escapeHtml(entry.Title)}" loading="lazy" />
          </a>
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.4rem;">
              <span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(badgeLabel)}</span>
              <span style="font-size:0.82rem; color:var(--color-charcoal-soft);">${BT_UI.formatDate(entry.CreatedAt)}</span>
            </div>
            <h3 style="margin-bottom:0.35rem;"><a href="${link}">${BT_UI.escapeHtml(entry.Title)}</a></h3>
            <p style="font-size:0.94rem; margin-bottom:0.85rem;">${BT_UI.escapeHtml(entry.Description)}</p>
            <div style="display:flex; flex-wrap:wrap; gap:0.55rem; align-items:center;">
              <a href="${link}" class="btn btn-sm btn-lime">View</a>
              ${entry.CreatorID ? `<a href="creator-profile.html?id=${encodeURIComponent(entry.CreatorID)}" class="btn btn-sm btn-white">Creator Profile</a>` : ""}
              ${canSave ? `<button type="button" class="btn btn-sm btn-pink wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.4rem 0.9rem;" data-wish-type="${BT_UI.escapeHtml(entry.ItemType)}" data-wish-id="${BT_UI.escapeHtml(entry.ItemID)}" data-wish-creator="${BT_UI.escapeHtml(entry.CreatorID)}">&#9829; Save</button>` : ""}
            </div>
          </div>
        </article>
      `;
    }).join("");

    BT_UI.bindWishlistButtons(container);

    if (loadMoreBtn) {
      loadMoreBtn.style.display = filtered.length > this.visibleCount ? "inline-flex" : "none";
    }
  }
};
