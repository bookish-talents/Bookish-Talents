/**
 * Bookish Talents — Global Search Results (search.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const initialQ = BT_UI.getQueryParam("q");
  const input = document.getElementById("search-page-input");
  const form = document.getElementById("search-page-form");
  if (input) input.value = initialQ;

  let results = { premades: [], services: [], creators: [] };
  let activeTab = "all";

  async function runSearch(query) {
    const label = document.getElementById("search-query-label");
    if (label) label.textContent = query ? `Showing results for "${query}"` : "Showing all marketplace listings & creators";
    try {
      results = await BT_API.request("searchMarketplace", { query });
      renderTabs();
    } catch (err) {
      document.getElementById("search-results-area").innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    }
  }

  function renderTabs() {
    const pCount = (results.premades || []).length;
    const sCount = (results.services || []).length;
    const cCount = (results.creators || []).length;
    const total = pCount + sCount + cCount;

    document.getElementById("count-all").textContent = total;
    document.getElementById("count-premades").textContent = pCount;
    document.getElementById("count-services").textContent = sCount;
    document.getElementById("count-creators").textContent = cCount;

    const area = document.getElementById("search-results-area");
    if (total === 0) {
      area.innerHTML = `<div class="empty-state"><h3>No matching results</h3><p>Try searching another keyword, genre, or creator name.</p></div>`;
      return;
    }

    let html = "";
    if (activeTab === "all" || activeTab === "premades") {
      if (pCount) {
        html += `<h2 style="margin-top:1.5rem;">Premades (${pCount})</h2><div class="cards-grid">${results.premades.map((p) => BT_UI.renderPremadeCard(p)).join("")}</div>`;
      } else if (activeTab === "premades") {
        html += `<div class="empty-state"><p>No matching premades.</p></div>`;
      }
    }
    if (activeTab === "all" || activeTab === "services") {
      if (sCount) {
        html += `<h2 style="margin-top:2rem;">Bookish Services (${sCount})</h2><div class="cards-grid">${results.services.map((s) => BT_UI.renderServiceCard(s)).join("")}</div>`;
      } else if (activeTab === "services") {
        html += `<div class="empty-state"><p>No matching services.</p></div>`;
      }
    }
    if (activeTab === "all" || activeTab === "creators") {
      if (cCount) {
        html += `<h2 style="margin-top:2rem;">Creators (${cCount})</h2><div class="cards-grid">${results.creators.map((c) => `
          <article class="listing-card">
            <div class="listing-card-body">
              <h3><a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}">${BT_UI.escapeHtml(c.CreatorName)}</a> ${BT_UI.verifiedBadge(c.IsVerified)}</h3>
              <p>${BT_UI.escapeHtml(c.Tagline || "")}</p>
              <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}" class="btn btn-sm btn-lime">View Profile</a>
            </div>
          </article>
        `).join("")}</div>`;
      } else if (activeTab === "creators") {
        html += `<div class="empty-state"><p>No matching creators.</p></div>`;
      }
    }

    area.innerHTML = html;
    BT_UI.bindWishlistButtons(area);
  }

  document.querySelectorAll("[data-search-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-search-tab]").forEach((b) => b.classList.remove("btn-lime"));
      btn.classList.add("btn-lime");
      activeTab = btn.dataset.searchTab;
      renderTabs();
    });
  });

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      history.replaceState(null, "", `search.html?q=${encodeURIComponent(q)}`);
      runSearch(q);
    });
  }

  await runSearch(initialQ);
});
