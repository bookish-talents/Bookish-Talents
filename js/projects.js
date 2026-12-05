/**
 * Bookish Talents — Bookish Projects Board, Bids/Comments & Author DM Handoff
 */
const BT_PROJECTS = {
  projects: [],
  allowance: null,
  filters: {
    query: "",
    category: "",
    status: ""
  },

  isComingSoonActive() {
    const comingSoonEl = document.getElementById("projects-coming-soon");
    const featureEl = document.getElementById("projects-feature-content");
    if (!featureEl) return false;
    if (comingSoonEl && getComputedStyle(comingSoonEl).display !== "none") {
      return getComputedStyle(featureEl).display === "none";
    }
    return false;
  },

  async init() {
    if (document.body.dataset.page !== "projects") return;
    if (this.isComingSoonActive()) return;

    this.bindFilters();
    this.bindCreateProjectForm();
    this.configureRolePanel();
    await this.loadBoard();
  },

  configureRolePanel() {
    const session = BT_API.getSession();
    const postPanel = document.getElementById("post-project-panel");
    const helperEl = document.getElementById("post-project-helper");
    const submitBtn = document.getElementById("create-project-submit");

    if (!postPanel) return;

    if (!session) {
      if (helperEl) {
        helperEl.innerHTML =
          'Sign in as an <strong>Author</strong> to post a project brief with requirements, budget range, and timeline.';
      }
      if (submitBtn) {
        submitBtn.textContent = "Login as Author to Post";
      }
      return;
    }

    if (session.role !== "Author") {
      if (helperEl) {
        helperEl.textContent =
          "Only Author accounts post project briefs. As a Creator, browse open projects on the right and submit your bid/comment.";
      }
      postPanel.querySelectorAll("input, select, textarea, button[type='submit']").forEach((el) => {
        el.disabled = true;
      });
    }
  },

  bindFilters() {
    const searchInput = document.getElementById("project-search-input");
    const categorySelect = document.getElementById("project-category-filter");
    const statusSelect = document.getElementById("project-status-filter");

    let debounceTimer = null;
    if (searchInput && !searchInput.dataset.bound) {
      searchInput.dataset.bound = "1";
      searchInput.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.filters.query = searchInput.value.trim();
          this.loadBoard();
        }, 220);
      });
    }

    if (categorySelect && !categorySelect.dataset.bound) {
      categorySelect.dataset.bound = "1";
      categorySelect.addEventListener("change", () => {
        this.filters.category = categorySelect.value;
        this.loadBoard();
      });
    }

    if (statusSelect && !statusSelect.dataset.bound) {
      statusSelect.dataset.bound = "1";
      statusSelect.addEventListener("change", () => {
        this.filters.status = statusSelect.value;
        this.loadBoard();
      });
    }
  },

  bindCreateProjectForm() {
    const form = document.getElementById("create-project-form");
    const submitBtn = document.getElementById("create-project-submit");
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const session = BT_API.getSession();
      if (!session) {
        const ret = encodeURIComponent(window.location.href);
        window.location.href = `login.html?redirect=${ret}`;
        return;
      }
      if (session.role !== "Author") {
        BT_UI.toast("Only Author accounts can post Bookish Projects.");
        return;
      }

      const payload = {
        title: (form.querySelector("[name='title']")?.value || "").trim(),
        category: (form.querySelector("[name='category']")?.value || "").trim(),
        budgetRange: (form.querySelector("[name='budgetRange']")?.value || "").trim(),
        duration: (form.querySelector("[name='duration']")?.value || "").trim(),
        requirements: (form.querySelector("[name='requirements']")?.value || "").trim()
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add("is-loading");
      }

      try {
        await BT_API.request("createProject", payload);
        form.reset();
        BT_UI.toast("Project brief published to Bookish Projects!");
        await this.loadBoard();
      } catch (err) {
        BT_UI.toast(err.message || "Could not publish project.");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove("is-loading");
        }
      }
    });
  },

  async loadBoard() {
    const listEl = document.getElementById("projects-feed-list");
    if (!listEl) return;

    try {
      const data = await BT_API.request("getProjectsBoard", {
        query: this.filters.query,
        category: this.filters.category,
        status: this.filters.status
      });
      this.projects = data.projects || [];
      this.allowance = data.allowance || null;
      this.renderAllowanceBanner();
      this.renderProjects();
    } catch (err) {
      listEl.innerHTML = `<div class="empty-state"><h3>Unable to load projects</h3><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    }
  },

  renderAllowanceBanner() {
    const banner = document.getElementById("projects-allowance-banner");
    if (!banner) return;

    const session = BT_API.getSession();
    if (!session || !this.allowance) {
      banner.style.display = "none";
      return;
    }

    banner.style.display = "flex";
    banner.style.justifyContent = "space-between";
    banner.style.alignItems = "center";
    banner.style.flexWrap = "wrap";
    banner.style.gap = "1rem";
    banner.style.marginBottom = "1.75rem";

    if (this.allowance.role === "Author") {
      const tierLabel = this.allowance.tier === "Pro" ? "Pro Author" : "Free Author";
      const proLimit = Number(window.BT_CONFIG?.AUTHOR_PLANS?.Pro?.monthlyProjectAllowance ?? 10);
      banner.innerHTML = `
        <div>
          <span class="sticker-tag sticker-lime">${BT_UI.escapeHtml(tierLabel)}</span>
          <strong style="margin-left:0.5rem;">Monthly Project Allowance (${BT_UI.escapeHtml(this.allowance.periodKey)}):</strong>
          <span>${Number(this.allowance.used)} of ${Number(this.allowance.limit)} used (${Number(this.allowance.remaining)} remaining; resets monthly without rollover).</span>
        </div>
        ${
          this.allowance.tier !== "Pro"
            ? `<a href="pricing.html" class="btn btn-sm btn-pink">Upgrade to Pro (${proLimit}/mo)</a>`
            : ""
        }
      `;
    } else if (this.allowance.role === "Creator") {
      const tierLabel = `${this.allowance.tier || "Free"} Creator`;
      banner.innerHTML = `
        <div>
          <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(tierLabel)}</span>
          <strong style="margin-left:0.5rem;">Monthly Bid Allowance (${BT_UI.escapeHtml(this.allowance.periodKey)}):</strong>
          <span>${Number(this.allowance.used)} of ${Number(this.allowance.limit)} used (${Number(this.allowance.remaining)} remaining; resets monthly without rollover).</span>
        </div>
        ${
          this.allowance.tier !== "Master"
            ? `<a href="pricing.html" class="btn btn-sm btn-lavender">View Higher Bid Tiers</a>`
            : ""
        }
      `;
    } else {
      banner.style.display = "none";
    }
  },

  renderTierBadge(tier) {
    const clean = String(tier || "Free");
    const cls =
      clean === "Master"
        ? "tier-master"
        : clean === "Super"
        ? "tier-super"
        : clean === "Pro"
        ? "tier-pro"
        : "tier-free";
    return `<span class="tier-badge ${cls}">${BT_UI.escapeHtml(clean)}</span>`;
  },

  renderStatusTag(status) {
    const clean = String(status || "Open");
    const cls =
      clean === "Open"
        ? "sticker-lime"
        : clean === "In Progress"
        ? "sticker-aqua"
        : "sticker-charcoal";
    return `<span class="sticker-tag ${cls}">${BT_UI.escapeHtml(clean)}</span>`;
  },

  renderProjects() {
    const listEl = document.getElementById("projects-feed-list");
    if (!listEl) return;

    if (!this.projects.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>No Bookish Projects match your filters</h3>
          <p>Try clearing a filter or check back soon for new author project briefs.</p>
        </div>
      `;
      return;
    }

    const session = BT_API.getSession();
    const isCreator = session && session.role === "Creator";
    const isProjectOwner = (proj) =>
      Boolean(session && session.role === "Author" && session.authorId && proj.AuthorID === session.authorId);

    listEl.innerHTML = this.projects
      .map((proj) => {
        const bids = Array.isArray(proj.Bids) ? proj.Bids : [];
        const canOwnerManage = isProjectOwner(proj);
        const canBid = Boolean(isCreator && String(proj.Status || "Open") === "Open");

        return `
          <article class="project-item-card" data-project-id="${BT_UI.escapeHtml(proj.ProjectID)}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem;">
              <div>
                <div style="display:flex; align-items:center; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.4rem;">
                  ${this.renderStatusTag(proj.Status)}
                  <span class="sticker-tag sticker-lavender">${BT_UI.escapeHtml(proj.Category || "Project")}</span>
                  <span style="font-size:0.82rem; color:var(--color-charcoal-soft);">Posted ${BT_UI.formatDate(proj.CreatedAt)}</span>
                </div>
                <h3 style="margin:0;">${BT_UI.escapeHtml(proj.Title)}</h3>
                <div class="listing-card-meta" style="margin:0.35rem 0 0;">
                  Posted by <strong>${BT_UI.escapeHtml(proj.AuthorName || "Author")}</strong> ${this.renderTierBadge(proj.AuthorTier)}
                </div>
              </div>

              ${
                canOwnerManage
                  ? `
                <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
                  <label style="font-size:0.8rem; font-weight:700;">Status:</label>
                  <select class="form-control js-project-status-select" data-project-id="${BT_UI.escapeHtml(proj.ProjectID)}" style="width:auto; padding:0.35rem 0.65rem; font-size:0.85rem;">
                    <option value="Open" ${proj.Status === "Open" ? "selected" : ""}>Open</option>
                    <option value="In Progress" ${proj.Status === "In Progress" ? "selected" : ""}>In Progress</option>
                    <option value="Closed" ${proj.Status === "Closed" ? "selected" : ""}>Closed</option>
                  </select>
                </div>
              `
                  : ""
              }
            </div>

            <div class="project-meta-pills">
              <span class="sticker-tag sticker-white">Budget: ${BT_UI.escapeHtml(proj.BudgetRange || "Flexible")}</span>
              <span class="sticker-tag sticker-white">Duration: ${BT_UI.escapeHtml(proj.Duration || "Flexible")}</span>
              <span class="sticker-tag sticker-aqua">${bids.length} ${bids.length === 1 ? "Bid / Comment" : "Bids / Comments"}</span>
            </div>

            <p style="white-space:pre-line; margin-bottom:0;">${BT_UI.escapeHtml(proj.Requirements)}</p>

            <div class="project-bids-box">
              <h4 style="font-family:var(--font-sans); font-size:0.95rem; font-weight:700; margin:0 0 0.75rem;">
                Bids &amp; Creator Comments (${bids.length})
              </h4>

              ${
                bids.length
                  ? bids
                      .map((bid) => {
                        const isVerified = String(bid.CreatorVerified || "").toLowerCase() === "true";
                        return `
                          <div class="project-bid-item">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.65rem;">
                              <div>
                                <strong>${BT_UI.escapeHtml(bid.CreatorName || "Creator")}</strong>
                                ${this.renderTierBadge(bid.CreatorTier)}
                                ${isVerified ? BT_UI.verifiedBadge(true) : ""}
                                <span style="font-size:0.8rem; color:var(--color-charcoal-soft); margin-left:0.35rem;">
                                  &bull; ${BT_UI.formatDate(bid.CreatedAt)}
                                </span>
                              </div>
                              <div style="display:flex; align-items:center; flex-wrap:wrap; gap:0.45rem;">
                                <span class="sticker-tag sticker-lime">Bid: ${BT_UI.escapeHtml(bid.ProposedPrice)}</span>
                                <span class="sticker-tag sticker-white">Est: ${BT_UI.escapeHtml(bid.EstimatedDuration)}</span>
                                ${
                                  canOwnerManage
                                    ? `
                                  <button type="button" class="btn btn-sm btn-pink js-message-bidder-btn"
                                    data-creator-id="${BT_UI.escapeHtml(bid.CreatorID)}"
                                    data-creator-name="${BT_UI.escapeHtml(bid.CreatorName || "Creator")}"
                                    data-project-id="${BT_UI.escapeHtml(proj.ProjectID)}"
                                    data-project-title="${BT_UI.escapeHtml(proj.Title)}">
                                    Message Creator
                                  </button>
                                `
                                    : ""
                                }
                              </div>
                            </div>
                            <p style="white-space:pre-line; margin:0.65rem 0 0; font-size:0.93rem;">${BT_UI.escapeHtml(bid.PitchComment)}</p>
                          </div>
                        `;
                      })
                      .join("")
                  : `<p style="font-size:0.9rem; color:var(--color-charcoal-soft); margin-bottom:0.5rem;">No bids or creator comments yet.</p>`
              }

              ${
                canBid
                  ? `
                <form class="project-bid-form js-project-bid-form" data-project-id="${BT_UI.escapeHtml(proj.ProjectID)}">
                  <div style="font-weight:700; font-size:0.9rem; margin-bottom:0.65rem;">Leave a Bid / Comment on This Project</div>
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:0.65rem;">
                    <div class="form-group" style="margin-bottom:0.5rem;">
                      <label>Your Proposed Rate / Price</label>
                      <input type="text" name="proposedPrice" class="form-control" placeholder="e.g., $350 USD" required />
                    </div>
                    <div class="form-group" style="margin-bottom:0.5rem;">
                      <label>Estimated Duration</label>
                      <input type="text" name="estimatedDuration" class="form-control" placeholder="e.g., 2–3 weeks" required />
                    </div>
                  </div>
                  <div class="form-group" style="margin-bottom:0.65rem;">
                    <label>Bid Note / Portfolio Comment</label>
                    <textarea name="pitchComment" class="form-control" rows="3" placeholder="Share your approach, relevant samples, or questions for the author..." required></textarea>
                  </div>
                  <button type="submit" class="btn btn-sm btn-pink">Submit Bid / Comment</button>
                </form>
              `
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");

    this.bindDynamicActions();
  },

  bindDynamicActions() {
    const listEl = document.getElementById("projects-feed-list");
    if (!listEl) return;

    listEl.querySelectorAll(".js-project-status-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const projectId = sel.dataset.projectId;
        const status = sel.value;
        try {
          await BT_API.request("updateProjectStatus", { projectId, status });
          BT_UI.toast(`Project marked as ${status}.`);
          await this.loadBoard();
        } catch (err) {
          BT_UI.toast(err.message || "Could not update project status.");
          await this.loadBoard();
        }
      });
    });

    listEl.querySelectorAll(".js-project-bid-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const projectId = form.dataset.projectId;
        const submitBtn = form.querySelector("button[type='submit']");
        const proposedPrice = (form.querySelector("[name='proposedPrice']")?.value || "").trim();
        const estimatedDuration = (form.querySelector("[name='estimatedDuration']")?.value || "").trim();
        const pitchComment = (form.querySelector("[name='pitchComment']")?.value || "").trim();

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.add("is-loading");
        }

        try {
          await BT_API.request("submitProjectBid", {
            projectId,
            proposedPrice,
            estimatedDuration,
            pitchComment
          });
          form.reset();
          BT_UI.toast("Your bid/comment has been posted!");
          await this.loadBoard();
        } catch (err) {
          BT_UI.toast(err.message || "Could not submit bid.");
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove("is-loading");
          }
        }
      });
    });

    listEl.querySelectorAll(".js-message-bidder-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof BT_MESSAGING !== "undefined" && typeof BT_MESSAGING.openStartModal === "function") {
          BT_MESSAGING.openStartModal({
            creatorId: btn.dataset.creatorId,
            creatorName: btn.dataset.creatorName,
            relatedItemType: "Project",
            relatedItemId: btn.dataset.projectId,
            relatedTitle: `Project: ${btn.dataset.projectTitle}`
          });
        } else {
          BT_UI.toast("Messaging modal is unavailable on this page.");
        }
      });
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  BT_PROJECTS.init();
});
