/**
 * Bookish Talents — Author Dashboard (author-dashboard.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const session = BT_API.getSession();
  if (!session || session.role !== "Author") {
    window.location.href = "login.html";
    return;
  }

  let currentMembership = null;

  function getProAuthorPricing() {
    const cfg = window.BT_CONFIG || {};
    const proCfg = (cfg.AUTHOR_PLANS && cfg.AUTHOR_PLANS.Pro) || {};
    return {
      monthly: Number(proCfg.monthlyPrice ?? 10),
      yearly: Number(proCfg.yearlyPrice ?? 99)
    };
  }

  // Sidebar tab switching
  function activateSection(secId) {
    document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((b) => {
      b.classList.toggle("active", b.dataset.sec === secId);
    });
    document.querySelectorAll(".dash-section").forEach((s) => {
      s.classList.toggle("active", s.id === `sec-${secId}`);
    });
  }

  document.querySelectorAll(".sidebar-nav-btn[data-sec]").forEach((btn) => {
    btn.addEventListener("click", () => activateSection(btn.dataset.sec));
  });

  if (window.location.hash) {
    const h = window.location.hash.replace("#", "");
    if (document.getElementById(`sec-${h}`)) activateSection(h);
  }

  document.getElementById("sidebar-logout-btn").addEventListener("click", async () => {
    try { await BT_API.request("logout", {}); } catch (e) {}
    BT_API.clearSession();
    window.location.href = "index.html";
  });

  function renderMembershipPanel(mem) {
    const container = document.getElementById("author-membership-panel");
    const tierBadgeEl = document.getElementById("author-tier-badge");
    const tier = (mem && mem.tier) || "Free";
    const status = (mem && mem.status) || "Active";
    const cycle = (mem && mem.billingCycle) || "Free";
    const expiresAt = mem && mem.expiresAt ? BT_UI.formatDate(mem.expiresAt) : "";
    const proPricing = getProAuthorPricing();

    if (tierBadgeEl) {
      tierBadgeEl.textContent = `${tier} Author • ${status}`;
      tierBadgeEl.className = `tier-badge tier-${String(tier).toLowerCase()}`;
    }

    if (!container) return;

    const isProActive = tier === "Pro" && status === "Active";
    container.innerHTML = `
      <div class="membership-banner ${status === "Expired" || status === "Pending payment" ? "is-warning" : ""}">
        <div>
          <span class="tier-badge tier-${BT_UI.escapeHtml(tier.toLowerCase())}">${BT_UI.escapeHtml(tier)} Author</span>
          <span class="status-pill">${BT_UI.escapeHtml(status)}</span>
          <h3 style="margin-top:0.5rem; margin-bottom:0.25rem;">${BT_UI.escapeHtml((mem && mem.label) || (tier + " Author"))}</h3>
          <p style="margin-bottom:0; font-size:0.9rem;">
            Billing: <strong>${BT_UI.escapeHtml(cycle)}</strong>
            ${expiresAt ? ` &bull; Expires: <strong>${BT_UI.escapeHtml(expiresAt)}</strong>` : ""}
            &bull; Directory Access: <strong>${isProActive ? "Full Searchable Directory & All Creator Links" : "Master Creator External Links Only"}</strong>
          </p>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
          ${!isProActive ? `
            <button type="button" class="btn btn-sm btn-lime" id="btn-upgrade-pro-monthly">Request Pro Monthly ($${BT_UI.escapeHtml(String(proPricing.monthly))}/mo)</button>
            <button type="button" class="btn btn-sm btn-pink" id="btn-upgrade-pro-yearly">Request Pro Yearly ($${BT_UI.escapeHtml(String(proPricing.yearly))}/yr)</button>
          ` : `
            <button type="button" class="btn btn-sm btn-white" id="btn-cancel-pro-membership">Cancel Pro Plan</button>
          `}
        </div>
      </div>
    `;

    const monthlyBtn = document.getElementById("btn-upgrade-pro-monthly");
    if (monthlyBtn) {
      monthlyBtn.addEventListener("click", () => requestProUpgrade("monthly"));
    }
    const yearlyBtn = document.getElementById("btn-upgrade-pro-yearly");
    if (yearlyBtn) {
      yearlyBtn.addEventListener("click", () => requestProUpgrade("yearly"));
    }
    const cancelBtn = document.getElementById("btn-cancel-pro-membership");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", async () => {
        if (!confirm("Cancel your Pro Author membership? You will revert to Free Author once cancelled.")) return;
        try {
          await BT_API.request("cancelPaidMembership", {});
          BT_UI.toast("Pro Author membership cancelled. Reverted to Free Author.");
          await loadMembership();
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    }
  }

  async function requestProUpgrade(billingCycle) {
    try {
      const res = await BT_API.request("requestMembershipUpgrade", {
        targetTier: "Pro",
        billingCycle
      });
      BT_UI.toast(res.message || `Pro Author (${billingCycle}) upgrade request submitted.`);
      await loadMembership();
    } catch (err) {
      BT_UI.toast(err.message);
    }
  }

  async function loadMembership() {
    try {
      const data = await BT_API.request("getMyMembership", {});
      currentMembership = data.membership || null;
      renderMembershipPanel(currentMembership);
    } catch (e) {
      renderMembershipPanel({ tier: "Free", status: "Active", billingCycle: "Free", label: "Free Author" });
    }
  }

  async function loadMyProjects() {
    const allowanceEl = document.getElementById("author-projects-allowance");
    const listEl = document.getElementById("author-projects-list");
    if (!listEl) return;

    try {
      const data = await BT_API.request("getProjectsBoard", { status: "" });
      const allowance = data.allowance || null;
      const allProjects = Array.isArray(data.projects) ? data.projects : [];
      const mine = session.authorId
        ? allProjects.filter((p) => p.AuthorID === session.authorId)
        : allProjects;

      if (allowanceEl && allowance) {
        const tierLabel = allowance.tier === "Pro" ? "Pro Author" : "Free Author";
        const defaultLimit = allowance.tier === "Pro" ? 10 : 3;
        allowanceEl.style.display = "flex";
        allowanceEl.style.justifyContent = "space-between";
        allowanceEl.style.alignItems = "center";
        allowanceEl.style.flexWrap = "wrap";
        allowanceEl.style.gap = "0.75rem";
        allowanceEl.innerHTML = `
          <div>
            <span class="tier-badge tier-${BT_UI.escapeHtml(String(allowance.tier || "Free").toLowerCase())}">${BT_UI.escapeHtml(tierLabel)}</span>
            <strong style="margin-left:0.5rem;">Monthly Projects (${BT_UI.escapeHtml(allowance.periodKey || "")}):</strong>
            <span>${Number(allowance.used || 0)} of ${Number(allowance.limit ?? defaultLimit)} posted (${Number(allowance.remaining || 0)} remaining).</span>
          </div>
          <a href="projects.html" class="btn btn-sm btn-lime">Post / Manage on Board</a>
        `;
      }

      if (!mine.length) {
        listEl.innerHTML = `
          <div class="empty-state">
            <h3>No projects posted yet</h3>
            <p>Post a project brief with your requirements, budget range, and duration to receive bids from creators.</p>
            <a href="projects.html" class="btn btn-sm btn-pink">Go to Bookish Projects</a>
          </div>
        `;
        return;
      }

      listEl.innerHTML = mine
        .map((proj) => {
          const bidCount = Array.isArray(proj.Bids) ? proj.Bids.length : Number(proj.BidCount || 0);
          return `
            <article class="collage-card" style="margin-bottom:1rem;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem;">
                <div>
                  <span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(proj.Category || "Project")}</span>
                  <span class="sticker-tag sticker-aqua" style="margin-left:0.35rem;">${bidCount} ${bidCount === 1 ? "Bid" : "Bids"}</span>
                  <h3 style="margin:0.5rem 0 0.25rem;">${BT_UI.escapeHtml(proj.Title)}</h3>
                  <div class="listing-card-meta" style="margin:0;">
                    Budget: <strong>${BT_UI.escapeHtml(proj.BudgetRange || "—")}</strong>
                    &bull; Duration: <strong>${BT_UI.escapeHtml(proj.Duration || "—")}</strong>
                    &bull; Posted ${BT_UI.formatDate(proj.CreatedAt)}
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                  <select class="form-control js-author-proj-status" data-project-id="${BT_UI.escapeHtml(proj.ProjectID)}" style="width:auto; padding:0.35rem 0.65rem; font-size:0.85rem;">
                    <option value="Open" ${proj.Status === "Open" ? "selected" : ""}>Open</option>
                    <option value="In Progress" ${proj.Status === "In Progress" ? "selected" : ""}>In Progress</option>
                    <option value="Closed" ${proj.Status === "Closed" ? "selected" : ""}>Closed</option>
                  </select>
                  <a href="projects.html" class="btn btn-sm btn-lavender">View Bids &amp; Message</a>
                </div>
              </div>
              <p style="margin:0.75rem 0 0; font-size:0.92rem; white-space:pre-line;">${BT_UI.escapeHtml(proj.Requirements || "")}</p>
            </article>
          `;
        })
        .join("");

      listEl.querySelectorAll(".js-author-proj-status").forEach((sel) => {
        sel.addEventListener("change", async () => {
          try {
            await BT_API.request("updateProjectStatus", {
              projectId: sel.dataset.projectId,
              status: sel.value
            });
            BT_UI.toast(`Project status updated to ${sel.value}.`);
            await loadMyProjects();
          } catch (err) {
            BT_UI.toast(err.message);
            await loadMyProjects();
          }
        });
      });
    } catch (err) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>Bookish Projects is currently coming soon. Once live, your posted projects and bids will appear here.</p>
        </div>
      `;
    }
  }

  await loadMembership();
  await loadMyProjects();

  // Load wishlist & overview counts
  await BT_WISHLIST.load("author-wishlist-grid");
  const items = BT_WISHLIST.items;
  document.getElementById("stat-saved-premades").textContent = items.filter((i) => i.ItemType === "Premade").length;
  document.getElementById("stat-saved-services").textContent = items.filter((i) => i.ItemType === "Service").length;
  document.getElementById("stat-saved-creators").textContent = items.filter((i) => i.ItemType === "Creator").length;

  document.querySelectorAll("[data-wish-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-wish-tab]").forEach((b) => b.className = "btn btn-sm btn-white");
      btn.className = "btn btn-sm btn-lime";
      BT_WISHLIST.setTab(btn.dataset.wishTab, "author-wishlist-grid");
    });
  });

  // Init messaging
  await BT_MESSAGING.initDashboardPane("author-messages-pane");
  const unread = BT_MESSAGING.conversations.reduce((sum, c) => sum + Number(c.UnreadCount || 0), 0);
  document.getElementById("stat-unread-messages").textContent = unread;

  // Account settings
  const nameInput = document.getElementById("author-settings-name");
  const emailInput = document.getElementById("author-settings-email");
  if (nameInput) nameInput.value = session.displayName || "";
  if (emailInput) emailInput.value = session.email || "";

  document.getElementById("author-profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = nameInput.value.trim();
    try {
      await BT_API.request("updateAuthorAccount", { fullName });
      session.displayName = fullName;
      BT_API.setSession(session);
      BT_UI.toast("Account name updated.");
    } catch (err) {
      BT_UI.toast(err.message);
    }
  });

  document.getElementById("author-password-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const currentPassword = e.target.querySelector("[name='currentPassword']").value;
    const newPassword = e.target.querySelector("[name='newPassword']").value;
    if (newPassword.length < 8) {
      BT_UI.toast("New password must be at least 8 characters.");
      return;
    }
    try {
      await BT_API.request("changePassword", { currentPassword, newPassword });
      e.target.reset();
      BT_UI.toast("Password changed successfully.");
    } catch (err) {
      BT_UI.toast(err.message);
    }
  });
});
