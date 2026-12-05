/**
 * Bookish Talents — Creator Directory (creators.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("creators-grid");
  const searchInput = document.getElementById("creator-search-input");
  const statusSelect = document.getElementById("creator-commission-filter");
  const PREVIEW_LIMIT = 3;

  let allCreators = [];
  let isFullAccess = true;
  let proPricing = getDefaultProPricing();

  function getDefaultProPricing(settings = null) {
    const cfg = window.BT_CONFIG || {};
    const proCfg = (cfg.AUTHOR_PLANS && cfg.AUTHOR_PLANS.Pro) || {};
    const dynPro = (settings && settings.tiers && settings.tiers.author && settings.tiers.author.Pro) || {};
    return {
      monthly: Number(dynPro.monthlyPrice ?? proCfg.monthlyPrice ?? 10),
      yearly: Number(dynPro.yearlyPrice ?? proCfg.yearlyPrice ?? 99)
    };
  }

  function getUnlockUrl() {
    const session = BT_API.getSession();
    if (!session) {
      return `login.html?redirect=${encodeURIComponent(window.location.href)}`;
    }
    return session.role === "Author" ? "author-dashboard.html" : "pricing.html";
  }

  function renderCreatorCard(c, { blurred = false } = {}) {
    const tier = c.MembershipTier || "Free";
    const safeImg = BT_UI.escapeHtml(
      BT_UI.safeUrl(c.ProfileImage, "https://placehold.co/500x500/FFB9D5/292929?text=Creator")
    );
    return `
      <article class="listing-card ${blurred ? "blurred-creator-card" : ""}" ${blurred ? 'aria-hidden="true"' : ""}>
        <div class="listing-card-media" style="aspect-ratio:1/1;">
          ${blurred
            ? `<img src="${safeImg}" alt="" loading="lazy" />`
            : `<a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">
                <img src="${safeImg}" alt="${BT_UI.escapeHtml(c.CreatorName)}" loading="lazy" />
              </a>`}
          <div class="card-badges-top">
            <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)}</span>
              <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
            </div>
          </div>
        </div>
        <div class="listing-card-body">
          <h3 class="listing-card-title">
            ${blurred
              ? `<span>${BT_UI.escapeHtml(c.CreatorName)}</span>`
              : `<a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">${BT_UI.escapeHtml(c.CreatorName)}</a>`}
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
            ${blurred
              ? `<span class="btn btn-sm btn-lime" style="width:100%;">View Profile</span>`
              : `<a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}" class="btn btn-sm btn-lime" style="width:100%;">View Profile</a>`}
          </div>
        </div>
      </article>
    `;
  }

  function renderUnlockCta(totalCount, visibleCount) {
    const hiddenCount = Math.max(0, totalCount - visibleCount);
    const unlockHref = BT_UI.escapeHtml(BT_UI.safeUrl(getUnlockUrl(), "pricing.html"));

    return `
      <div class="creator-unlock-banner collage-card" style="grid-column:1 / -1; background:var(--color-lavender); text-align:center; padding:2rem 1.5rem;">
        <span class="sticker-tag sticker-pink">Pro Author Membership</span>
        <h2 style="margin-top:0.75rem;">Unlock the Full Creator Directory</h2>
        <p style="max-width:640px; margin:0.5rem auto 1.25rem;">
          Previewing the top ${visibleCount} creator${visibleCount === 1 ? "" : "s"}${hiddenCount ? ` — ${hiddenCount} more creator${hiddenCount === 1 ? "" : "s"} in the directory are blurred for Free/guest view` : ""}. Upgrade to <strong>Pro Author</strong> ($${BT_UI.escapeHtml(String(proPricing.monthly))}/month or $${BT_UI.escapeHtml(String(proPricing.yearly))}/year) to browse the full searchable directory, view complete creator profiles, and access external links across all creator tiers.
        </p>
        <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
          <a href="${unlockHref}" class="btn btn-lime">Unlock the Full List with Pro Subscription</a>
          <a href="pricing.html" class="btn btn-white">Compare Membership Plans</a>
        </div>
      </div>
    `;
  }

  try {
    const data = await BT_API.request("getCreators", {});
    proPricing = getDefaultProPricing(data && (data.settings || data.platformSettings));
    if (data && data.directoryLocked) {
      isFullAccess = false;
      allCreators = Array.isArray(data.previewCreators) ? data.previewCreators : (data.creators || []);
    } else {
      isFullAccess = data && data.isProAuthor !== undefined ? Boolean(data.isProAuthor) : true;
      allCreators = data.creators || [];
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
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

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><h3>No creators found</h3><p>Try a different keyword or commission filter.</p></div>`;
      return;
    }

    if (isFullAccess) {
      grid.innerHTML = filtered.map((c) => renderCreatorCard(c, { blurred: false })).join("");
      return;
    }

    const topCreators = filtered.slice(0, PREVIEW_LIMIT);
    const blurredCreators = filtered.slice(PREVIEW_LIMIT);

    grid.innerHTML =
      topCreators.map((c) => renderCreatorCard(c, { blurred: false })).join("") +
      renderUnlockCta(filtered.length, topCreators.length) +
      blurredCreators.map((c) => renderCreatorCard(c, { blurred: true })).join("");
  }

  if (searchInput) searchInput.addEventListener("input", render);
  if (statusSelect) statusSelect.addEventListener("change", render);
  render();
});
