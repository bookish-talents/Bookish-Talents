/**
 * Bookish Talents — Shared UI, Navigation, Escaping & Helpers
 */
const BT_UI = {
  escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  toast(message) {
    let el = document.getElementById("bt-toast");
    if (!el) {
      el = document.createElement("div");/**
 * Bookish Talents — Shared UI, Navigation, Escaping & Helpers
 */
const BT_UI = {
  escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  toast(message) {
    let el = document.getElementById("bt-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bt-toast";
      el.className = "toast-banner";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.style.display = "block";
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.style.display = "none";
    }, 3600);
  },

  getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key) || "";
  },

  formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  },

  formatServicePrice(service) {
    const type = service.PricingType;
    if (type === "Starting From") {
      return `Starting from $${Number(service.StartingPrice || 0).toFixed(0)}`;
    }
    if (type === "Fixed Price") {
      const unit = service.PricingUnit ? ` ${this.escapeHtml(service.PricingUnit)}` : "";
      return `$${Number(service.FixedPrice || 0).toFixed(0)}${unit}`;
    }
    if (type === "Price Range") {
      return `$${Number(service.MinimumPrice || 0).toFixed(0)}–$${Number(service.MaximumPrice || 0).toFixed(0)}`;
    }
    return "Contact for quote";
  },

  verifiedBadge(isVerified) {
    if (!isVerified || String(isVerified).toLowerCase() === "false") return "";
    return `<span class="verified-badge" title="Verified Creator Profile">&#10003; Verified</span>`;
  },

  artOriginTag(item) {
    const raw = String(
      item.ArtOrigin || item.ArtType || item.ArtworkType || item.ArtSource || ""
    ).trim();
    if (!raw) return "";

    const lower = raw.toLowerCase();
    const isHandIllustrated =
      lower.includes("hand") || lower.includes("illustrat") || lower.includes("custom");
    const isStockArt = lower.includes("stock");

    if (!isHandIllustrated && !isStockArt) return "";

    const label = isHandIllustrated ? "Hand-illustrated" : "Uses stock art";
    const badgeClass = isHandIllustrated ? "sticker-tag sticker-pink" : "sticker-tag sticker-aqua";
    return `<span class="${badgeClass}">${this.escapeHtml(label)}</span>`;
  },

  renderAboutDropdown(currentPath) {
    const isAboutPage = ["pricing.html", "faqs.html", "contact.html"].includes(currentPath);
    return `
      <li class="nav-dropdown">
        <button type="button" class="nav-dropdown-trigger ${isAboutPage ? 'active' : ''}" aria-expanded="false">
          About &#9662;
        </button>
        <ul class="nav-dropdown-menu">
          <li><a href="pricing.html" class="${currentPath === 'pricing.html' ? 'active' : ''}">Pricing</a></li>
          <li><a href="faqs.html" class="${currentPath === 'faqs.html' ? 'active' : ''}">FAQs</a></li>
          <li><a href="contact.html" class="${currentPath === 'contact.html' ? 'active' : ''}">Contact</a></li>
        </ul>
      </li>
    `;
  },

  renderNavbar() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const session = BT_API.getSession();
    const role = session ? session.role : null;
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const isHome = currentPath === "index.html";
    const aboutDropdownHtml = this.renderAboutDropdown(currentPath);
    const sharedLinksHtml = `
      <li><a href="index.html" class="${isHome ? 'active' : ''}">Home</a></li>
      <li><a href="browse.html" class="${currentPath === 'browse.html' ? 'active' : ''}">Browse Premade</a></li>
      <li><a href="services.html" class="${currentPath === 'services.html' ? 'active' : ''}">Bookish Services</a></li>
      <li><a href="projects.html" class="${currentPath === 'projects.html' ? 'active' : ''}">Bookish Projects</a></li>
      <li><a href="creators.html" class="${currentPath === 'creators.html' ? 'active' : ''}">Creators</a></li>
      ${aboutDropdownHtml}
    `;

    let navItemsHtml = "";

    if (!session) {
      navItemsHtml = `
        ${sharedLinksHtml}
        <li><a href="login.html" class="nav-cta">Login / Register</a></li>
      `;
    } else if (role === "Author") {
      navItemsHtml = `
        ${sharedLinksHtml}
        <li><a href="author-dashboard.html#wishlist">My Wishlist</a></li>
        <li><a href="author-dashboard.html#messages">My Messages</a></li>
        <li><a href="author-dashboard.html#settings" class="nav-cta">My Account</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    } else if (role === "Creator") {
      navItemsHtml = `
        ${sharedLinksHtml}
        <li><a href="creator-dashboard.html#messages">My Messages</a></li>
        <li><a href="creator-dashboard.html" class="nav-cta">Creator Dashboard</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    } else if (role === "Admin") {
      navItemsHtml = `
        ${sharedLinksHtml}
        <li><a href="admin-dashboard.html" class="nav-cta">Admin Dashboard</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    }

    header.innerHTML = `
      <nav class="nav-bar" aria-label="Main Navigation">
        <a href="index.html" class="brand-logo">
          <span>Bookish Talents</span>
          <span class="brand-badge">Studio</span>
        </a>
        <button type="button" class="mobile-menu-toggle" id="mobile-menu-btn" aria-expanded="false" aria-label="Toggle menu">Menu</button>
        <ul class="nav-links" id="nav-links-list">
          ${navItemsHtml}
        </ul>
      </nav>
    `;

    header.querySelectorAll(".nav-dropdown").forEach((dropdown) => {
      const trigger = dropdown.querySelector(".nav-dropdown-trigger");
      if (!trigger) return;
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
      });
    });

    if (!this._outsideClickBound) {
      this._outsideClickBound = true;
      document.addEventListener("click", (e) => {
        const currentHeader = document.getElementById("site-header");
        if (!currentHeader) return;
        currentHeader.querySelectorAll(".nav-dropdown.open").forEach((dropdown) => {
          if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
            const trigger = dropdown.querySelector(".nav-dropdown-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
          }
        });
      });
    }

    const menuBtn = document.getElementById("mobile-menu-btn");
    const navList = document.getElementById("nav-links-list");
    if (menuBtn && navList) {
      const syncHeaderOffset = () => {
        const currentHeader = document.getElementById("site-header");
        if (!currentHeader) return;
        const rect = currentHeader.getBoundingClientRect();
        const height = Math.round(rect.height || 64);
        document.documentElement.style.setProperty("--header-height", `${height}px`);
      };

      this._syncHeaderOffset = syncHeaderOffset;
      syncHeaderOffset();

      const setMenuState = (open) => {
        if (open) syncHeaderOffset();
        navList.classList.toggle("open", open);
        menuBtn.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menuBtn.innerHTML = open ? "&times;" : "Menu";
        document.body.style.overflow = open ? "hidden" : "";
        if (!open) {
          navList.querySelectorAll(".nav-dropdown.open").forEach((dropdown) => {
            dropdown.classList.remove("open");
            const trigger = dropdown.querySelector(".nav-dropdown-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
          });
        }
      };

      menuBtn.addEventListener("click", () => {
        const nextOpen = !navList.classList.contains("open");
        setMenuState(nextOpen);
      });

      navList.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuState(false));
      });

      if (!this._resizeBound) {
        this._resizeBound = true;
        window.addEventListener("resize", () => {
          if (typeof this._syncHeaderOffset === "function") {
            this._syncHeaderOffset();
          }
        });
      }
    }

    const logoutBtn = document.getElementById("bt-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        document.body.style.overflow = "";
        try {
          await BT_API.request("logout", {});
        } catch (e) {}
        BT_API.clearSession();
        window.location.href = "index.html";
      });
    }
  },

  renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const session = BT_API.getSession();
    const role = session ? session.role : null;

    let accountHeading = "Get Started";
    let accountLinksHtml = `
      <li><a href="login.html">Member Login</a></li>
      <li><a href="register.html">Join as an Author</a></li>
      <li><a href="creator-application.html">Apply as a Creator</a></li>
    `;

    if (role === "Author") {
      accountHeading = "My Account";
      accountLinksHtml = `
        <li><a href="author-dashboard.html#wishlist">My Wishlist</a></li>
        <li><a href="author-dashboard.html#messages">My Messages</a></li>
        <li><a href="author-dashboard.html#settings">Account Settings</a></li>
      `;
    } else if (role === "Creator") {
      accountHeading = "Creator Studio";
      accountLinksHtml = `
        <li><a href="creator-dashboard.html">Creator Dashboard</a></li>
        <li><a href="creator-dashboard.html#messages">My Messages</a></li>
        <li><a href="creator-dashboard.html#premades">Manage Listings</a></li>
      `;
    } else if (role === "Admin") {
      accountHeading = "Admin";
      accountLinksHtml = `
        <li><a href="admin-dashboard.html">Admin Dashboard</a></li>
      `;
    }

    footer.innerHTML = `
      <div class="container-inner">
        <div class="footer-grid">
          <div>
            <div class="brand-logo" style="color: var(--color-warm-white); margin-bottom: 0.85rem;">
              <span>Bookish Talents</span>
              <span class="brand-badge" style="color: var(--color-charcoal);">Est. 2026</span>
            </div>
            <p style="color: rgba(255,253,247,0.82); max-width: 340px;">
              A playful, editorial creative marketplace connecting independent authors, publishers, and bookish creatives.
            </p>
          </div>
          <div>
            <div class="footer-heading">Marketplace</div>
            <ul class="footer-links">
              <li><a href="browse.html">Browse Premades</a></li>
              <li><a href="services.html">Bookish Services</a></li>
              <li><a href="projects.html">Bookish Projects</a></li>
              <li><a href="creators.html">Creator Directory</a></li>
              <li><a href="search.html">Global Search</a></li>
              <li><a href="pricing.html">Pricing</a></li>
              <li><a href="faqs.html">FAQs</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-heading">${accountHeading}</div>
            <ul class="footer-links">
              ${accountLinksHtml}
            </ul>
          </div>
          <div>
            <div class="footer-heading">Get in Touch</div>
            <ul class="footer-links">
              <li><a href="contact.html">Send an Enquiry</a></li>
              <li><a href="mailto:bookishtalents@gmail.com">bookishtalents@gmail.com</a></li>
              <li>
                <a href="https://instagram.com/bookishtalents" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.5rem;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                  <span>@bookishtalents</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} Bookish Talents. All rights reserved.</span>
          <span>Crafted for independent authors &amp; bookish artists.</span>
        </div>
      </div>
    `;
  },

  renderPremadeCard(item, savedIds = new Set()) {
    const img = this.escapeHtml(item.Image1 || "https://placehold.co/600x450/E4D3FF/292929?text=Premade+Design");
    const isSaved = savedIds.has(item.ID);
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";
    const avail = this.escapeHtml(item.Availability || "Available");
    const availClass = avail === "Sold" ? "sticker-charcoal" : (avail === "On Hold" ? "sticker-pink" : "sticker-aqua");

    return `
      <article class="listing-card">
        <div class="listing-card-media">
          <a href="product.html?id=${encodeURIComponent(item.ID)}">
            <img src="${img}" alt="${this.escapeHtml(item.Title)}" loading="lazy" />
          </a>
          <div class="card-badges-top">
            <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              ${isFeatured ? `<span class="sticker-tag">Featured</span>` : ""}
              <span class="sticker-tag ${availClass}">${avail}</span>
              ${this.artOriginTag(item)}
            </div>
            <button type="button" class="wishlist-heart-btn ${isSaved ? 'saved' : ''}"
              data-wish-type="Premade" data-wish-id="${this.escapeHtml(item.ID)}" data-wish-creator="${this.escapeHtml(item.CreatorID)}"
              title="Save to Wishlist" aria-label="Save to Wishlist">&#9829;</button>
          </div>
        </div>
        <div class="listing-card-body">
          <div class="listing-card-meta">
            ${this.escapeHtml(item.Category)} ${item.Genre ? `&bull; ${this.escapeHtml(item.Genre)}` : ""}
          </div>
          <h3 class="listing-card-title">
            <a href="product.html?id=${encodeURIComponent(item.ID)}">${this.escapeHtml(item.Title)}</a>
          </h3>
          <div class="listing-card-meta">
            by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${this.escapeHtml(item.CreatorName || "Creator")}</strong></a>
            ${this.verifiedBadge(item.CreatorVerified)}
          </div>
          <div class="listing-card-footer">
            <span class="price-tag">$${Number(item.Price || 0).toFixed(0)}</span>
            <a href="product.html?id=${encodeURIComponent(item.ID)}" class="btn btn-sm btn-lavender">View Details</a>
          </div>
        </div>
      </article>
    `;
  },

  renderServiceCard(item, savedIds = new Set()) {
    const img = this.escapeHtml(item.Image1 || "https://placehold.co/600x450/C8F0EF/292929?text=Bookish+Service");
    const isSaved = savedIds.has(item.ServiceID);
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";

    return `
      <article class="listing-card">
        <div class="listing-card-media">
          <a href="service.html?id=${encodeURIComponent(item.ServiceID)}">
            <img src="${img}" alt="${this.escapeHtml(item.Title)}" loading="lazy" />
          </a>
          <div class="card-badges-top">
            <div>
              ${isFeatured ? `<span class="sticker-tag">Featured</span>` : `<span class="sticker-tag sticker-lavender">Service</span>`}
            </div>
            <button type="button" class="wishlist-heart-btn ${isSaved ? 'saved' : ''}"
              data-wish-type="Service" data-wish-id="${this.escapeHtml(item.ServiceID)}" data-wish-creator="${this.escapeHtml(item.CreatorID)}"
              title="Save to Wishlist" aria-label="Save to Wishlist">&#9829;</button>
          </div>
        </div>
        <div class="listing-card-body">
          <div class="listing-card-meta">${this.escapeHtml(item.Category)}</div>
          <h3 class="listing-card-title">
            <a href="service.html?id=${encodeURIComponent(item.ServiceID)}">${this.escapeHtml(item.Title)}</a>
          </h3>
          <div class="listing-card-meta">
            by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${this.escapeHtml(item.CreatorName || "Creator")}</strong></a>
            ${this.verifiedBadge(item.CreatorVerified)}
          </div>
          <p style="font-size:0.88rem; color:var(--color-charcoal-soft);">
            ${this.escapeHtml((item.Description || "").slice(0, 95))}${(item.Description || "").length > 95 ? "..." : ""}
          </p>
          <div class="listing-card-footer">
            <span class="price-tag">${this.formatServicePrice(item)}</span>
            <a href="service.html?id=${encodeURIComponent(item.ServiceID)}" class="btn btn-sm btn-pink">Explore</a>
          </div>
        </div>
      </article>
    `;
  },

  bindWishlistButtons(root = document) {
    root.querySelectorAll(".wishlist-heart-btn").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        const session = BT_API.getSession();
        if (!session) {
          const ret = encodeURIComponent(window.location.href);
          window.location.href = `login.html?redirect=${ret}`;
          return;
        }
        if (session.role !== "Author") {
          BT_UI.toast("Only Author accounts can save items to a wishlist.");
          return;
        }
        const itemType = btn.dataset.wishType;
        const itemId = btn.dataset.wishId;
        const creatorId = btn.dataset.wishCreator;
        const isSaved = btn.classList.contains("saved");
        try {
          if (isSaved) {
            await BT_API.request("removeWishlistItem", { itemType, itemId });
            btn.classList.remove("saved");
            BT_UI.toast("Removed from wishlist.");
          } else {
            await BT_API.request("addWishlistItem", { itemType, itemId, creatorId });
            btn.classList.add("saved");
            BT_UI.toast("Saved to your wishlist!");
          }
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  },

  async fileToBase64(file) {
    if (!window.BT_CONFIG.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error("Only JPG, PNG, and WEBP images are supported.");
    }
    if (file.size > window.BT_CONFIG.MAX_IMAGE_BYTES) {
      throw new Error("Each image must be under 4 MB.");
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        const base64 = result.split(",")[1];
        resolve({
          fileName: file.name,
          mimeType: file.type,
          base64Data: base64
        });
      };
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.readAsDataURL(file);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  BT_UI.renderNavbar();
  BT_UI.renderFooter();
});
      el.id = "bt-toast";
      el.className = "toast-banner";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.style.display = "block";
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.style.display = "none";
    }, 3600);
  },

  getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key) || "";
  },

  formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  },

  formatServicePrice(service) {
    const type = service.PricingType;
    if (type === "Starting From") {
      return `Starting from $${Number(service.StartingPrice || 0).toFixed(0)}`;
    }
    if (type === "Fixed Price") {
      const unit = service.PricingUnit ? ` ${this.escapeHtml(service.PricingUnit)}` : "";
      return `$${Number(service.FixedPrice || 0).toFixed(0)}${unit}`;
    }
    if (type === "Price Range") {
      return `$${Number(service.MinimumPrice || 0).toFixed(0)}–$${Number(service.MaximumPrice || 0).toFixed(0)}`;
    }
    return "Contact for quote";
  },

  verifiedBadge(isVerified) {
    if (!isVerified || String(isVerified).toLowerCase() === "false") return "";
    return `<span class="verified-badge" title="Verified Creator Profile">&#10003; Verified</span>`;
  },

  artOriginTag(item) {
    const raw = String(
      item.ArtOrigin || item.ArtType || item.ArtworkType || item.ArtSource || ""
    ).trim();
    if (!raw) return "";

    const lower = raw.toLowerCase();
    const isHandIllustrated =
      lower.includes("hand") || lower.includes("illustrat") || lower.includes("custom");
    const isStockArt = lower.includes("stock");

    if (!isHandIllustrated && !isStockArt) return "";

    const label = isHandIllustrated ? "Hand-illustrated" : "Uses stock art";
    const badgeClass = isHandIllustrated ? "sticker-tag sticker-pink" : "sticker-tag sticker-aqua";
    return `<span class="${badgeClass}">${this.escapeHtml(label)}</span>`;
  },

  renderAboutDropdown(currentPath) {
    const isAboutPage = ["pricing.html", "faqs.html", "contact.html"].includes(currentPath);
    return `
      <li class="nav-dropdown">
        <button type="button" class="nav-dropdown-trigger ${isAboutPage ? 'active' : ''}" aria-expanded="false">
          About &#9662;
        </button>
        <ul class="nav-dropdown-menu">
          <li><a href="pricing.html" class="${currentPath === 'pricing.html' ? 'active' : ''}">Pricing</a></li>
          <li><a href="faqs.html" class="${currentPath === 'faqs.html' ? 'active' : ''}">FAQs</a></li>
          <li><a href="contact.html" class="${currentPath === 'contact.html' ? 'active' : ''}">Contact</a></li>
        </ul>
      </li>
    `;
  },

  renderNavbar() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const session = BT_API.getSession();
    const role = session ? session.role : null;
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const isHome = currentPath === "index.html";
    const aboutDropdownHtml = this.renderAboutDropdown(currentPath);

    let navItemsHtml = "";

    if (!session) {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? 'active' : ''}">Home</a></li>
        <li><a href="browse.html" class="${currentPath === 'browse.html' ? 'active' : ''}">Browse Premade</a></li>
        <li><a href="services.html" class="${currentPath === 'services.html' ? 'active' : ''}">Bookish Services</a></li>
        <li><a href="creators.html" class="${currentPath === 'creators.html' ? 'active' : ''}">Creators</a></li>
        ${aboutDropdownHtml}
        <li><a href="login.html" class="nav-cta">Login / Register</a></li>
      `;
    } else if (role === "Author") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? 'active' : ''}">Home</a></li>
        <li><a href="browse.html" class="${currentPath === 'browse.html' ? 'active' : ''}">Browse Premade</a></li>
        <li><a href="services.html" class="${currentPath === 'services.html' ? 'active' : ''}">Bookish Services</a></li>
        <li><a href="creators.html" class="${currentPath === 'creators.html' ? 'active' : ''}">Creators</a></li>
        ${aboutDropdownHtml}
        <li><a href="author-dashboard.html#wishlist">My Wishlist</a></li>
        <li><a href="author-dashboard.html#messages">My Messages</a></li>
        <li><a href="author-dashboard.html#settings" class="nav-cta">My Account</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    } else if (role === "Creator") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? 'active' : ''}">Home</a></li>
        <li><a href="browse.html" class="${currentPath === 'browse.html' ? 'active' : ''}">Browse Premade</a></li>
        <li><a href="services.html" class="${currentPath === 'services.html' ? 'active' : ''}">Bookish Services</a></li>
        <li><a href="creators.html" class="${currentPath === 'creators.html' ? 'active' : ''}">Creators</a></li>
        ${aboutDropdownHtml}
        <li><a href="creator-dashboard.html#messages">My Messages</a></li>
        <li><a href="creator-dashboard.html" class="nav-cta">Creator Dashboard</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    } else if (role === "Admin") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? 'active' : ''}">Home</a></li>
        <li><a href="browse.html" class="${currentPath === 'browse.html' ? 'active' : ''}">Browse Premade</a></li>
        <li><a href="services.html" class="${currentPath === 'services.html' ? 'active' : ''}">Bookish Services</a></li>
        <li><a href="creators.html" class="${currentPath === 'creators.html' ? 'active' : ''}">Creators</a></li>
        ${aboutDropdownHtml}
        <li><a href="admin-dashboard.html" class="nav-cta">Admin Dashboard</a></li>
        <li><button type="button" id="bt-logout-btn" class="nav-logout-btn">Logout</button></li>
      `;
    }

    header.innerHTML = `
      <nav class="nav-bar" aria-label="Main Navigation">
        <a href="index.html" class="brand-logo">
          <span>Bookish Talents</span>
          <span class="brand-badge">Studio</span>
        </a>
        <button type="button" class="mobile-menu-toggle" id="mobile-menu-btn" aria-expanded="false" aria-label="Toggle menu">Menu</button>
        <ul class="nav-links" id="nav-links-list">
          ${navItemsHtml}
        </ul>
      </nav>
    `;

    header.querySelectorAll(".nav-dropdown").forEach((dropdown) => {
      const trigger = dropdown.querySelector(".nav-dropdown-trigger");
      if (!trigger) return;
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
      });
    });

    if (!this._outsideClickBound) {
      this._outsideClickBound = true;
      document.addEventListener("click", (e) => {
        const currentHeader = document.getElementById("site-header");
        if (!currentHeader) return;
        currentHeader.querySelectorAll(".nav-dropdown.open").forEach((dropdown) => {
          if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
            const trigger = dropdown.querySelector(".nav-dropdown-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
          }
        });
      });
    }

    const menuBtn = document.getElementById("mobile-menu-btn");
    const navList = document.getElementById("nav-links-list");
    if (menuBtn && navList) {
      const syncHeaderOffset = () => {
        const currentHeader = document.getElementById("site-header");
        if (!currentHeader) return;
        const rect = currentHeader.getBoundingClientRect();
        const height = Math.round(rect.height || 64);
        document.documentElement.style.setProperty("--header-height", `${height}px`);
      };

      this._syncHeaderOffset = syncHeaderOffset;
      syncHeaderOffset();

      const setMenuState = (open) => {
        if (open) syncHeaderOffset();
        navList.classList.toggle("open", open);
        menuBtn.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menuBtn.innerHTML = open ? "&times;" : "Menu";
        document.body.style.overflow = open ? "hidden" : "";
        if (!open) {
          navList.querySelectorAll(".nav-dropdown.open").forEach((dropdown) => {
            dropdown.classList.remove("open");
            const trigger = dropdown.querySelector(".nav-dropdown-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
          });
        }
      };

      menuBtn.addEventListener("click", () => {
        const nextOpen = !navList.classList.contains("open");
        setMenuState(nextOpen);
      });

      navList.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuState(false));
      });

      if (!this._resizeBound) {
        this._resizeBound = true;
        window.addEventListener("resize", () => {
          if (typeof this._syncHeaderOffset === "function") {
            this._syncHeaderOffset();
          }
        });
      }
    }

    const logoutBtn = document.getElementById("bt-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        document.body.style.overflow = "";
        try {
          await BT_API.request("logout", {});
        } catch (e) {}
        BT_API.clearSession();
        window.location.href = "index.html";
      });
    }
  },

  renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const session = BT_API.getSession();
    const role = session ? session.role : null;

    let accountHeading = "Get Started";
    let accountLinksHtml = `
      <li><a href="login.html">Member Login</a></li>
      <li><a href="register.html">Join as an Author</a></li>
      <li><a href="creator-application.html">Apply as a Creator</a></li>
    `;

    if (role === "Author") {
      accountHeading = "My Account";
      accountLinksHtml = `
        <li><a href="author-dashboard.html#wishlist">My Wishlist</a></li>
        <li><a href="author-dashboard.html#messages">My Messages</a></li>
        <li><a href="author-dashboard.html#settings">Account Settings</a></li>
      `;
    } else if (role === "Creator") {
      accountHeading = "Creator Studio";
      accountLinksHtml = `
        <li><a href="creator-dashboard.html">Creator Dashboard</a></li>
        <li><a href="creator-dashboard.html#messages">My Messages</a></li>
        <li><a href="creator-dashboard.html#premades">Manage Listings</a></li>
      `;
    } else if (role === "Admin") {
      accountHeading = "Admin";
      accountLinksHtml = `
        <li><a href="admin-dashboard.html">Admin Dashboard</a></li>
      `;
    }

    footer.innerHTML = `
      <div class="container-inner">
        <div class="footer-grid">
          <div>
            <div class="brand-logo" style="color: var(--color-warm-white); margin-bottom: 0.85rem;">
              <span>Bookish Talents</span>
              <span class="brand-badge" style="color: var(--color-charcoal);">Est. 2026</span>
            </div>
            <p style="color: rgba(255,253,247,0.82); max-width: 340px;">
              A playful, editorial creative marketplace connecting independent authors, publishers, and bookish creatives.
            </p>
          </div>
          <div>
            <div class="footer-heading">Marketplace</div>
            <ul class="footer-links">
              <li><a href="browse.html">Browse Premades</a></li>
              <li><a href="services.html">Bookish Services</a></li>
              <li><a href="creators.html">Creator Directory</a></li>
              <li><a href="search.html">Global Search</a></li>
              <li><a href="pricing.html">Pricing</a></li>
              <li><a href="faqs.html">FAQs</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-heading">${accountHeading}</div>
            <ul class="footer-links">
              ${accountLinksHtml}
            </ul>
          </div>
          <div>
            <div class="footer-heading">Get in Touch</div>
            <ul class="footer-links">
              <li><a href="contact.html">Send an Enquiry</a></li>
              <li><a href="mailto:bookishtalents@gmail.com">bookishtalents@gmail.com</a></li>
              <li>
                <a href="https://instagram.com/bookishtalents" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.5rem;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                  <span>@bookishtalents</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} Bookish Talents. All rights reserved.</span>
          <span>Crafted for independent authors &amp; bookish artists.</span>
        </div>
      </div>
    `;
  },

  renderPremadeCard(item, savedIds = new Set()) {
    const img = this.escapeHtml(item.Image1 || "https://placehold.co/600x450/E4D3FF/292929?text=Premade+Design");
    const isSaved = savedIds.has(item.ID);
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";
    const avail = this.escapeHtml(item.Availability || "Available");
    const availClass = avail === "Sold" ? "sticker-charcoal" : (avail === "On Hold" ? "sticker-pink" : "sticker-aqua");

    return `
      <article class="listing-card">
        <div class="listing-card-media">
          <a href="product.html?id=${encodeURIComponent(item.ID)}">
            <img src="${img}" alt="${this.escapeHtml(item.Title)}" loading="lazy" />
          </a>
          <div class="card-badges-top">
            <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              ${isFeatured ? `<span class="sticker-tag">Featured</span>` : ""}
              <span class="sticker-tag ${availClass}">${avail}</span>
              ${this.artOriginTag(item)}
            </div>
            <button type="button" class="wishlist-heart-btn ${isSaved ? 'saved' : ''}"
              data-wish-type="Premade" data-wish-id="${this.escapeHtml(item.ID)}" data-wish-creator="${this.escapeHtml(item.CreatorID)}"
              title="Save to Wishlist" aria-label="Save to Wishlist">&#9829;</button>
          </div>
        </div>
        <div class="listing-card-body">
          <div class="listing-card-meta">
            ${this.escapeHtml(item.Category)} ${item.Genre ? `&bull; ${this.escapeHtml(item.Genre)}` : ""}
          </div>
          <h3 class="listing-card-title">
            <a href="product.html?id=${encodeURIComponent(item.ID)}">${this.escapeHtml(item.Title)}</a>
          </h3>
          <div class="listing-card-meta">
            by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${this.escapeHtml(item.CreatorName || "Creator")}</strong></a>
            ${this.verifiedBadge(item.CreatorVerified)}
          </div>
          <div class="listing-card-footer">
            <span class="price-tag">$${Number(item.Price || 0).toFixed(0)}</span>
            <a href="product.html?id=${encodeURIComponent(item.ID)}" class="btn btn-sm btn-lavender">View Details</a>
          </div>
        </div>
      </article>
    `;
  },

  renderServiceCard(item, savedIds = new Set()) {
    const img = this.escapeHtml(item.Image1 || "https://placehold.co/600x450/C8F0EF/292929?text=Bookish+Service");
    const isSaved = savedIds.has(item.ServiceID);
    const isFeatured = String(item.IsFeatured).toLowerCase() === "true";

    return `
      <article class="listing-card">
        <div class="listing-card-media">
          <a href="service.html?id=${encodeURIComponent(item.ServiceID)}">
            <img src="${img}" alt="${this.escapeHtml(item.Title)}" loading="lazy" />
          </a>
          <div class="card-badges-top">
            <div>
              ${isFeatured ? `<span class="sticker-tag">Featured</span>` : `<span class="sticker-tag sticker-lavender">Service</span>`}
            </div>
            <button type="button" class="wishlist-heart-btn ${isSaved ? 'saved' : ''}"
              data-wish-type="Service" data-wish-id="${this.escapeHtml(item.ServiceID)}" data-wish-creator="${this.escapeHtml(item.CreatorID)}"
              title="Save to Wishlist" aria-label="Save to Wishlist">&#9829;</button>
          </div>
        </div>
        <div class="listing-card-body">
          <div class="listing-card-meta">${this.escapeHtml(item.Category)}</div>
          <h3 class="listing-card-title">
            <a href="service.html?id=${encodeURIComponent(item.ServiceID)}">${this.escapeHtml(item.Title)}</a>
          </h3>
          <div class="listing-card-meta">
            by <a href="creator-profile.html?id=${encodeURIComponent(item.CreatorID)}"><strong>${this.escapeHtml(item.CreatorName || "Creator")}</strong></a>
            ${this.verifiedBadge(item.CreatorVerified)}
          </div>
          <p style="font-size:0.88rem; color:var(--color-charcoal-soft);">
            ${this.escapeHtml((item.Description || "").slice(0, 95))}${(item.Description || "").length > 95 ? "..." : ""}
          </p>
          <div class="listing-card-footer">
            <span class="price-tag">${this.formatServicePrice(item)}</span>
            <a href="service.html?id=${encodeURIComponent(item.ServiceID)}" class="btn btn-sm btn-pink">Explore</a>
          </div>
        </div>
      </article>
    `;
  },

  bindWishlistButtons(root = document) {
    root.querySelectorAll(".wishlist-heart-btn").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        const session = BT_API.getSession();
        if (!session) {
          const ret = encodeURIComponent(window.location.href);
          window.location.href = `login.html?redirect=${ret}`;
          return;
        }
        if (session.role !== "Author") {
          BT_UI.toast("Only Author accounts can save items to a wishlist.");
          return;
        }
        const itemType = btn.dataset.wishType;
        const itemId = btn.dataset.wishId;
        const creatorId = btn.dataset.wishCreator;
        const isSaved = btn.classList.contains("saved");
        try {
          if (isSaved) {
            await BT_API.request("removeWishlistItem", { itemType, itemId });
            btn.classList.remove("saved");
            BT_UI.toast("Removed from wishlist.");
          } else {
            await BT_API.request("addWishlistItem", { itemType, itemId, creatorId });
            btn.classList.add("saved");
            BT_UI.toast("Saved to your wishlist!");
          }
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  },

  async fileToBase64(file) {
    if (!window.BT_CONFIG.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error("Only JPG, PNG, and WEBP images are supported.");
    }
    if (file.size > window.BT_CONFIG.MAX_IMAGE_BYTES) {
      throw new Error("Each image must be under 4 MB.");
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        const base64 = result.split(",")[1];
        resolve({
          fileName: file.name,
          mimeType: file.type,
          base64Data: base64
        });
      };
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.readAsDataURL(file);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  BT_UI.renderNavbar();
  BT_UI.renderFooter();
});
