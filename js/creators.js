/**
 * Bookish Talents — Creator Directory (creators.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("creators-grid");
  const searchInput = document.getElementById("creator-search-input");
  const statusSelect = document.getElementById("creator-commission-filter");
  let allCreators = [];

  try {
    const data = await BT_API.request("getCreators", {});
    allCreators = data.creators || [];
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    return;
  }

  function render() {
    const q = searchInput.value.trim().toLowerCase();
    const status = statusSelect.value;

    const filtered = allCreators.filter((c) => {
      if (status && (c.CommissionStatus || "") !== status) return false;
      if (q) {
        const hay = `${c.CreatorName} ${c.Username} ${c.Tagline} ${c.Bio} ${c.ServiceSummary || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    grid.innerHTML = filtered.length
      ? filtered.map((c) => `
        <article class="listing-card">
          <div class="listing-card-media" style="aspect-ratio:1/1;">
            <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">
              <img src="${BT_UI.escapeHtml(c.ProfileImage || 'https://placehold.co/500x500/FFB9D5/292929?text=Creator')}" alt="${BT_UI.escapeHtml(c.CreatorName)}" loading="lazy" />
            </a>
            <div class="card-badges-top">
              <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
            </div>
          </div>
          <div class="listing-card-body">
            <h3 class="listing-card-title">
              <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">${BT_UI.escapeHtml(c.CreatorName)}</a>
              ${BT_UI.verifiedBadge(c.IsVerified)}
            </h3>
            <p style="font-weight:600; font-size:0.9rem; margin-bottom:0.4rem;">${BT_UI.escapeHtml(c.Tagline || "")}</p>
            <p style="font-size:0.86rem; color:var(--color-charcoal-soft);">
              ${BT_UI.escapeHtml((c.Bio || "").slice(0, 100))}${(c.Bio || "").length > 100 ? "..." : ""}
            </p>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
              <span class="sticker-tag sticker-lavender">${Number(c.PremadeCount || 0)} Premades</span>
              <span class="sticker-tag sticker-pink">${Number(c.ServiceCount || 0)} Services</span>
            </div>
            <div class="listing-card-footer">
              <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}" class="btn btn-sm btn-lime" style="width:100%;">View Profile</a>
            </div>
          </div>
        </article>
      `).join("")
      : `<div class="empty-state"><h3>No creators found</h3><p>Try a different keyword or commission filter.</p></div>`;
  }

  searchInput.addEventListener("input", render);
  statusSelect.addEventListener("change", render);
  render();
});
