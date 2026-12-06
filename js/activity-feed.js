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

  formatNewCreatorTitle(rawTitle) {
    const clean = String(rawTitle || "").trim();
    if (!clean) return "A fresh new creator just joined the shelf!";
    if (/^say hello to/i.test(clean)) return clean;
    const withoutPrefix = clean
      .replace(/^Welcome to Bookish Talents,\s*/i, "")
      .replace(/!$/, "")
      .trim();
    return `Say hello to ${withoutPrefix} — fresh on the shelf!`;
  },

  formatNewCreatorDescription(rawDesc) {
    const clean = String(rawDesc || "").trim();
    if (!clean) {
      return "A brand-new creative studio just joined Bookish Talents — ready to craft covers, artwork, and bookish magic.";
    }
    if (/^a brand-new creative studio just joined/i.test(clean)) {
      return clean;
    }
    return `A brand-new creative studio just joined Bookish Talents! What they do: ${clean}`;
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
      const isNewCreator = entry.ActivityType === "NEW_CREATOR";
      const fallbackImg = isNewCreator
        ? "https://placehold.co/260x260/FFB9D5/292929?text=New+Talent"
        : "https://placehold.co/260x260/E4D3FF/292929?text=Bookish+Talents";
      const img = BT_UI.escapeHtml(entry.ImageURL || fallbackImg);
      const link = this.getLink(entry);
      const badgeLabel = isNewCreator ? "NEW BOOKISH TALENT ADDED" : String(entry.ActivityType || "").replace(/_/g, " ");
      const badgeClass = isNewCreator ? "sticker-lime" : "sticker-lavender";
      const canSave = !isNewCreator && (entry.ItemType === "Premade" || entry.ItemType === "Service");

      const displayTitle = isNewCreator ? this.formatNewCreatorTitle(entry.Title) : String(entry.Title || "");
      const displayDesc = isNewCreator ? this.formatNewCreatorDescription(entry.Description) : String(entry.Description || "");

      const buttonsHtml = isNewCreator
        ? `<a href="${link}" class="btn btn-sm btn-lime">Meet the Creator &rarr;</a>`
        : `
            <a href="${link}" class="btn btn-sm btn-lime">View</a>
            ${entry.CreatorID ? `<a href="creator-profile.html?id=${encodeURIComponent(entry.CreatorID)}" class="btn btn-sm btn-white">Creator Profile</a>` : ""}
            ${canSave ? `<button type="button" class="btn btn-sm btn-pink wishlist-heart-btn" style="width:auto; height:auto; border-radius:999px; padding:0.4rem 0.9rem;" data-wish-type="${BT_UI.escapeHtml(entry.ItemType)}" data-wish-id="${BT_UI.escapeHtml(entry.ItemID)}" data-wish-creator="${BT_UI.escapeHtml(entry.CreatorID)}">&#9829; Save</button>` : ""}
          `;

      return `
        <article class="feed-card" style="${isNewCreator ? "background:linear-gradient(135deg, var(--color-warm-white) 0%, rgba(255, 185, 213, 0.24) 100%); border-width:2.5px; box-shadow:6px 6px 0 var(--color-charcoal);" : ""}">
          <a href="${link}">
            <img class="feed-thumb" src="${img}" alt="${BT_UI.escapeHtml(displayTitle)}" loading="lazy" />
          </a>
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <span class="sticker-tag ${badgeClass}" style="${isNewCreator ? "font-size:0.78rem; padding:0.35rem 0.95rem;" : ""}">${BT_UI.escapeHtml(badgeLabel)}</span>
              <span style="font-size:0.82rem; color:var(--color-charcoal-soft);">${BT_UI.formatDate(entry.CreatedAt)}</span>
            </div>
            <h3 style="margin-bottom:0.35rem;"><a href="${link}">${BT_UI.escapeHtml(displayTitle)}</a></h3>
            <p style="font-size:0.94rem; margin-bottom:0.85rem;">${BT_UI.escapeHtml(displayDesc)}</p>
            <div style="display:flex; flex-wrap:wrap; gap:0.55rem; align-items:center;">
              ${buttonsHtml}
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
