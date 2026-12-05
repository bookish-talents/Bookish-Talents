/**
 * Bookish Talents — Bookish Services Directory (services.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("services-grid");
  if (!grid) return;

  const catSelect = document.getElementById("filter-service-category");
  const creatorSelect = document.getElementById("filter-service-creator");
  const priceSelect = document.getElementById("filter-service-price");
  const sortSelect = document.getElementById("filter-service-sort");
  const searchInput = document.getElementById("filter-service-search");

  let allServices = [];
  let savedIds = new Set();

  try {
    const [data, catData] = await Promise.all([
      BT_API.request("getServices", {}),
      BT_API.request("getCategories", { type: "Service" })
    ]);
    allServices = data.services || [];
    const cats = catData.categories || [];

    if (catSelect) {
      catSelect.innerHTML = `<option value="">All Categories</option>` +
        cats.map((c) => `<option value="${BT_UI.escapeHtml(c.CategoryName)}">${BT_UI.escapeHtml(c.CategoryName)}</option>`).join("");

      const initialCat = BT_UI.getQueryParam("category");
      if (initialCat) catSelect.value = initialCat;
    }

    if (creatorSelect) {
      const creators = [...new Map(allServices.map((s) => [s.CreatorID, s.CreatorName])).entries()];
      creatorSelect.innerHTML = `<option value="">All Creators</option>` +
        creators.map(([id, name]) => `<option value="${BT_UI.escapeHtml(id)}">${BT_UI.escapeHtml(name)}</option>`).join("");
    }

    if (BT_API.getSession()?.role === "Author") {
      const wish = await BT_API.request("getWishlist", {});
      (wish.items || []).filter((w) => w.ItemType === "Service").forEach((w) => savedIds.add(w.ItemID));
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p>${BT_UI.escapeHtml(err.message)}</p></div>`;
    return;
  }

  function getBasePrice(s) {
    if (s.PricingType === "Starting From") return Number(s.StartingPrice || 0);
    if (s.PricingType === "Fixed Price") return Number(s.FixedPrice || 0);
    if (s.PricingType === "Price Range") return Number(s.MinimumPrice || 0);
    return 0;
  }

  function applyFilters() {
    const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const cat = catSelect ? catSelect.value : "";
    const creator = creatorSelect ? creatorSelect.value : "";
    const price = priceSelect ? priceSelect.value : "";
    const sort = sortSelect ? sortSelect.value : "";

    let list = allServices.filter((s) => {
      if (cat && s.Category !== cat) return false;
      if (creator && s.CreatorID !== creator) return false;
      const p = getBasePrice(s);
      if (price === "under100" && p >= 100) return false;
      if (price === "100to300" && (p < 100 || p > 300)) return false;
      if (price === "over300" && p <= 300) return false;
      if (q) {
        const hay = `${s.Title} ${s.Description} ${s.WhatsIncluded} ${s.Category} ${s.Keywords} ${s.CreatorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "newest") list.sort((a, b) => new Date(b.CreatedAt) - new Date(a.CreatedAt));
    else if (sort === "price_asc") list.sort((a, b) => getBasePrice(a) - getBasePrice(b));
    else if (sort === "price_desc") list.sort((a, b) => getBasePrice(b) - getBasePrice(a));
    else {
      list.sort((a, b) => {
        const fa = String(a.IsFeatured).toLowerCase() === "true" ? 1 : 0;
        const fb = String(b.IsFeatured).toLowerCase() === "true" ? 1 : 0;
        if (fa !== fb) return fb - fa;
        return Math.random() - 0.5;
      });
    }

    grid.innerHTML = list.length
      ? list.map((s) => BT_UI.renderServiceCard(s, savedIds)).join("")
      : `<div class="empty-state"><h3>No services match your filters</h3><p>Try adjusting your search or category.</p></div>`;
    BT_UI.bindWishlistButtons(grid);
  }

  [catSelect, creatorSelect, priceSelect, sortSelect].forEach((el) => {
    if (el) el.addEventListener("change", applyFilters);
  });
  if (searchInput) searchInput.addEventListener("input", applyFilters);
  applyFilters();
});
