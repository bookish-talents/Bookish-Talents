/**
 * Bookish Talents — Creator Directory (creators.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("creators-grid");
  const searchInput = document.getElementById("creator-search-input");
  const statusSelect = document.getElementById("creator-commission-filter");
  let allCreators = [];

  function renderLockedDirectory(message) {
    const session = BT_API.getSession();
    const ctaHref = !session
      ? "login.html?redirect=" + encodeURIComponent(window.location.href)
      : (session.role === "Author" ? "author-dashboard.html" : "pricing.html");
    const ctaLabel = !session
      ? "Sign In to Check Membership"
      : (session.role === "Author" ? "Upgrade to Pro Author" : "View Membership Plans");

    if (searchInput) searchInput.disabled = true;
    if (statusSelect) statusSelect.disabled = true;

    grid.innerHTML = `
      <div class="empty-state" style="background:var(--color-lavender); grid-column:1 / -1;">
        <span class="sticker-tag sticker-pink">Pro Author Feature</span>
        <h2 style="margin-top:0.75rem;">Full Creator Directory is Pro Author Only</h2>
        <p style="max-width:620px; margin:0 auto 1.25rem;">
          ${BT_UI.escapeHtml(message || "Pro Authors ($10/month or $99/year) have access to the complete searchable creator directory, full creator profiles, and external links across all creator tiers. Free Authors can still browse premades and services, message creators, and view Master Creator external links.")}
        </p>
        <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
          <a href="${ctaHref}" class="btn btn-lime">${ctaLabel}</a>
          <a href="pricing.html" class="btn btn-white">Compare Plans</a>
        </div>
      </div>
    `;
  }

  try {
    const data = await BT_API.request("getCreators", {});
    if (data && data.directoryLocked) {
      renderLockedDirectory(data.message);
      return;
    }
    allCreators = data.creators || [];
  } catch (err) {
    const msg = String(err.message || "");
    if (msg.toLowerCase().includes("pro author") || msg.toLowerCase().includes("directory")) {
      renderLockedDirectory(msg);
    } else {
      grid.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(msg)}</p></div>`;
    }
    return;
  }

  function render() {
    const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const status = statusSelect ? statusSelect.value : "";

    const filtered = allCreators.filter((c) => {
      if (status && (c.CommissionStatus || "") !== status) return false;
      if (q) {
        const hay = `${c.CreatorName} ${c.Username} ${c.Tagline} ${c.Bio} ${c.MembershipTier || ""} ${c.ServiceSummary || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    grid.innerHTML = filtered.length
      ? filtered.map((c) => {
        const tier = c.MembershipTier || "Free";
        return `
          <article class="listing-card">
            <div class="listing-card-media" style="aspect-ratio:1/1;">
              <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">
                <img src="${BT_UI.escapeHtml(c.ProfileImage || 'https://placehold.co/500x500/FFB9D5/292929?text=Creator')}" alt="${BT_UI.escapeHtml(c.CreatorName)}" loading="lazy" />
              </a>
              <div class="card-badges-top">
                <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                  <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)}</span>
                  <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
                </div>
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
        `;
      }).join("")
      : `<div class="empty-state"><h3>No creators found</h3><p>Try a different keyword or commission filter.</p></div>`;
  }

  if (searchInput) searchInput.addEventListener("input", render);
  if (statusSelect) statusSelect.addEventListener("change", render);
  render();
});
