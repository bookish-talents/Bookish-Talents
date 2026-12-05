/**
 * Bookish Talents — Homepage (Marketing & Community Feed) + Browse Premades
 */
document.addEventListener("DOMContentLoaded", async () => {
  const page = document.body.dataset.page;

  // Bind global search forms anywhere on page
  document.querySelectorAll(".js-global-search").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("input[name='q']");
      const q = input ? input.value.trim() : "";
      window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    });
  });

  if (page === "home") {
    const session = BT_API.getSession();
    const marketingView = document.getElementById("logged-out-home");
    const communityView = document.getElementById("logged-in-home");

    if (session) {
      if (marketingView) marketingView.style.display = "none";
      if (communityView) {
        communityView.style.display = "block";
        const greeting = document.getElementById("feed-user-greeting");
        if (greeting) greeting.textContent = `Welcome back, ${session.displayName || "Reader"}!`;
        BT_FEED.init();
      }
    } else {
      if (marketingView) marketingView.style.display = "block";
      if (communityView) communityView.style.display = "none";
      await loadMarketingHomepage();
    }
  }

  if (page === "browse") {
    await initBrowsePremades();
  }

  if (page === "contact") {
    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", handleContactSubmit);
    }
  }
});

async function loadMarketingHomepage() {
  try {
    const data = await BT_API.request("getHomepageData", {});

    // 1. Premade Categories
    const premadeCatsEl = document.getElementById("home-premade-categories");
    if (premadeCatsEl) {
      const cats = (data.categories || []).filter((c) => c.CategoryType === "Premade" || c.CategoryType === "Both");
      premadeCatsEl.innerHTML = cats.map((c) => `
        <a href="browse.html?category=${encodeURIComponent(c.CategoryName)}" class="category-pill-card">
          <strong>${BT_UI.escapeHtml(c.CategoryName)}</strong>
          <span style="font-size:0.82rem; color:var(--color-charcoal-soft); margin-top:0.35rem;">Explore designs &rarr;</span>
        </a>
      `).join("");
    }

    // 2. Featured Premades
    const featuredEl = document.getElementById("home-featured-premades");
    if (featuredEl) {
      const items = data.featuredPremades || [];
      featuredEl.innerHTML = items.length
        ? items.map((p) => BT_UI.renderPremadeCard(p)).join("")
        : `<div class="empty-state"><p>Featured premades will appear here once approved.</p></div>`;
      BT_UI.bindWishlistButtons(featuredEl);
    }

    // 3. Latest Premades
    const latestEl = document.getElementById("home-latest-premades");
    if (latestEl) {
      const items = data.latestPremades || [];
      latestEl.innerHTML = items.length
        ? items.map((p) => BT_UI.renderPremadeCard(p)).join("")
        : `<div class="empty-state"><p>No premades published yet.</p></div>`;
      BT_UI.bindWishlistButtons(latestEl);
    }

    // 4. Explore Bookish Services
    const servicesEl = document.getElementById("home-services");
    if (servicesEl) {
      const items = data.featuredServices || [];
      servicesEl.innerHTML = items.length
        ? items.map((s) => BT_UI.renderServiceCard(s)).join("")
        : `<div class="empty-state"><p>No services published yet.</p></div>`;
      BT_UI.bindWishlistButtons(servicesEl);
    }

    // 5. Popular Service Categories
    const serviceCatsEl = document.getElementById("home-service-categories");
    if (serviceCatsEl) {
      const cats = (data.categories || []).filter((c) => c.CategoryType === "Service" || c.CategoryType === "Both");
      serviceCatsEl.innerHTML = cats.map((c) => `
        <a href="services.html?category=${encodeURIComponent(c.CategoryName)}" class="category-pill-card" style="background:var(--color-lavender);">
          <strong>${BT_UI.escapeHtml(c.CategoryName)}</strong>
          <span style="font-size:0.82rem; margin-top:0.35rem;">Browse specialists &rarr;</span>
        </a>
      `).join("");
    }

    // 6. Featured Creators
    const creatorsEl = document.getElementById("home-featured-creators");
    if (creatorsEl) {
      const creators = data.featuredCreators || [];
      creatorsEl.innerHTML = creators.length
        ? creators.map((c) => {
          const safeAvatar = BT_UI.escapeHtml(
            BT_UI.safeUrl(c.ProfileImage, "https://placehold.co/400x400/FFB9D5/292929?text=Creator")
          );
          return `
            <article class="listing-card">
              <div class="listing-card-media" style="aspect-ratio:1/1;">
                <img src="${safeAvatar}" alt="${BT_UI.escapeHtml(c.CreatorName)}" loading="lazy" />
              </div>
              <div class="listing-card-body">
                <h3 class="listing-card-title">${BT_UI.escapeHtml(c.CreatorName)} ${BT_UI.verifiedBadge(c.IsVerified)}</h3>
                <p style="font-size:0.9rem; color:var(--color-charcoal-soft);">${BT_UI.escapeHtml(c.Tagline || "")}</p>
                <div class="listing-card-footer">
                  <span class="sticker-tag sticker-aqua">${BT_UI.escapeHtml(c.CommissionStatus || "Open")}</span>
                  <a href="creator-profile.html?id=${encodeURIComponent(c.CreatorID)}" class="btn btn-sm btn-pink">View Profile</a>
                </div>
              </div>
            </article>
          `;
        }).join("")
        : `<div class="empty-state"><p>Creators will be showcased here.</p></div>`;
    }
  } catch (err) {
    console.warn("Homepage load notice:", err.message);
  }

  // Newsletter signup
  const nlForm = document.getElementById("newsletter-form");
  if (nlForm) {
    nlForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = nlForm.querySelector("input[name='email']");
      const email = emailInput ? emailInput.value.trim() : "";
      try {
        await BT_API.request("subscribeNewsletter", { email });
        nlForm.reset();
        BT_UI.toast("Subscribed to the Bookish Talents dispatch!");
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  }

  // Home contact form
  const homeContact = document.getElementById("home-contact-form");
  if (homeContact) {
    homeContact.addEventListener("submit", handleContactSubmit);
  }
}

async function handleContactSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const payload = {
    name: form.querySelector("[name='name']").value.trim(),
    email: form.querySelector("[name='email']").value.trim(),
    subject: form.querySelector("[name='subject']").value.trim(),
    message: form.querySelector("[name='message']").value.trim()
  };
  try {
    await BT_API.request("submitContactEnquiry", payload);
    form.reset();
    BT_UI.toast("Thank you! Your message has been received.");
  } catch (err) {
    BT_UI.toast(err.message);
  }
}

async function initBrowsePremades() {
  const grid = document.getElementById("premades-grid");
  if (!grid) return;

  const catSelect = document.getElementById("filter-category");
  const genreInput = document.getElementById("filter-genre");
  const priceSelect = document.getElementById("filter-price");
  const availSelect = document.getElementById("filter-availability");
  const creatorSelect = document.getElementById("filter-creator");
  const sortSelect = document.getElementById("filter-sort");
  const searchInput = document.getElementById("filter-search");

  let allPremades = [];
  let savedIds = new Set();

  try {
    const [data, catData] = await Promise.all([
      BT_API.request("getPremades", {}),
      BT_API.request("getCategories", { type: "Premade" })
    ]);
    allPremades = data.premades || [];
    const cats = catData.categories || [];

    if (catSelect) {
      catSelect.innerHTML = `<option value="">All Categories</option>` +
        cats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");

      const initialCat = BT_UI.getQueryParam("category");
      if (initialCat) catSelect.value = initialCat;
    }

    if (creatorSelect) {
      const creators = [...new Map(allPremades.map((p) => [p.CreatorID, p.CreatorName])).entries()];
      creatorSelect.innerHTML = `<option value="">All Creators</option>` +
        creators.map(([id, name]) => `<option value="${BT_UI.escapeHtml(id)}">${BT_UI.escapeHtml(name)}</option>`).join("");
    }

    if (BT_API.getSession()?.role === "Author") {
      const wish = await BT_API.request("getWishlist", {});
      (wish.items || []).filter((w) => w.ItemType === "Premade").forEach((w) => savedIds.add(w.ItemID));
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    return;
  }

  function applyFilters() {
    const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const cat = catSelect ? catSelect.value : "";
    const genre = genreInput ? genreInput.value.trim().toLowerCase() : "";
    const price = priceSelect ? priceSelect.value : "";
    const avail = availSelect ? availSelect.value : "";
    const creator = creatorSelect ? creatorSelect.value : "";
    const sort = sortSelect ? sortSelect.value : "";

    let list = allPremades.filter((p) => {
      if (cat && p.Category !== cat) return false;
      if (genre && !(p.Genre || "").toLowerCase().includes(genre)) return false;
      if (avail && p.Availability !== avail) return false;
      if (creator && p.CreatorID !== creator) return false;
      const numPrice = Number(p.Price || 0);
      if (price === "under50" && numPrice >= 50) return false;
      if (price === "50to150" && (numPrice < 50 || numPrice > 150)) return false;
      if (price === "over150" && numPrice <= 150) return false;
      if (q) {
        const hay = `${p.Title} ${p.Description} ${p.Category} ${p.Genre} ${p.Keywords} ${p.CreatorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "newest") {
      list.sort((a, b) => new Date(b.CreatedAt) - new Date(a.CreatedAt));
    } else if (sort === "oldest") {
      list.sort((a, b) => new Date(a.CreatedAt) - new Date(b.CreatedAt));
    } else if (sort === "price_asc") {
      list.sort((a, b) => Number(a.Price) - Number(b.Price));
    } else if (sort === "price_desc") {
      list.sort((a, b) => Number(b.Price) - Number(a.Price));
    } else {
      // Random by default, keeping Featured items boosted
      list.sort((a, b) => {
        const fa = String(a.IsFeatured).toLowerCase() === "true" ? 1 : 0;
        const fb = String(b.IsFeatured).toLowerCase() === "true" ? 1 : 0;
        if (fa !== fb) return fb - fa;
        return Math.random() - 0.5;
      });
    }

    grid.innerHTML = list.length
      ? list.map((p) => BT_UI.renderPremadeCard(p, savedIds)).join("")
      : `<div class="empty-state"><h3>No premades match your filters</h3><p>Try clearing one or more filters to see more designs.</p></div>`;
    BT_UI.bindWishlistButtons(grid);
  }

  [catSelect, priceSelect, availSelect, creatorSelect, sortSelect].forEach((el) => {
    if (el) el.addEventListener("change", applyFilters);
  });
  [genreInput, searchInput].forEach((el) => {
    if (el) el.addEventListener("input", applyFilters);
  });
  applyFilters();
}
