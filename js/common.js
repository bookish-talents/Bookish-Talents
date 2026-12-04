/**
 * Bookish Talents — Shared UI, Navigation, Escaping & Helpers
 */
const BT_UI = {
  FAVICON_URL: "assets/Bookish talents-favicon.svg",
  HEADER_LOGO_URL: "assets/Bookish talents-logo-header.svg",
  FOOTER_LOGO_URL: "assets/Bookish talents-logo-footer.svg",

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

  applyFavicon() {
    const href = this.FAVICON_URL;
    if (!href) return;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    const lower = href.toLowerCase();
    if (lower.endsWith(".svg")) {
      link.type = "image/svg+xml";
    } else if (lower.endsWith(".png")) {
      link.type = "image/png";
    } else if (lower.endsWith(".ico")) {
      link.type = "image/x-icon";
    }
    link.href = href;
  },

  renderBrandLogo(logoUrl = "", extraStyle = "", badgeText = "", badgeStyle = "") {
    const safeSrc = this.escapeHtml(logoUrl || "");
    const imgHtml = safeSrc
      ? `<img src="${safeSrc}" alt="Bookish Talents" class="brand-logo-img" />`
      : `<span>Bookish Talents</span>`;
    const badgeHtml = badgeText
      ? `<span class="brand-badge" style="${badgeStyle}">${this.escapeHtml(badgeText)}</span>`
      : "";
    return `
      <span class="brand-logo" style="${extraStyle}">
        ${imgHtml}
        ${badgeHtml}
      </span>
    `;
  },

  renderMobileMenuToggleContent(isOpen = false) {
    if (isOpen) return "&times;";
    return `
      <span class="mobile-lines-icon" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </span>
    `;
  },

  setButtonLoading(btn, isLoading, loadingText = "") {
    if (!btn) return;
    if (isLoading) {
      if (btn.dataset.btOrigHtml === undefined) {
        btn.dataset.btOrigHtml = btn.innerHTML;
        btn.dataset.btOrigDisabled = btn.disabled ? "1" : "0";
      }
      btn.classList.add("is-loading");
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      if (loadingText) {
        btn.textContent = loadingText;
      }
    } else {
      btn.classList.remove("is-loading");
      btn.removeAttribute("aria-busy");
      if (btn.dataset.btOrigHtml !== undefined) {
        btn.innerHTML = btn.dataset.btOrigHtml;
        btn.disabled = btn.dataset.btOrigDisabled === "1";
        delete btn.dataset.btOrigHtml;
        delete btn.dataset.btOrigDisabled;
      } else {
        btn.disabled = false;
      }
    }
  },

  async runWithLoading(btn, fn, loadingText = "") {
    this.setButtonLoading(btn, true, loadingText);
    try {
      return await fn();
    } finally {
      this.setButtonLoading(btn, false);
    }
  },

  initGlobalButtonFeedback() {
    if (this._buttonFeedbackBound) return;
    this._buttonFeedbackBound = true;

    const releaseSoon = (btn) => {
      if (!btn) return;
      clearTimeout(btn._btLoadingTimer);
      btn._btLoadingTimer = setTimeout(() => {
        if (!btn.dataset.btManualLoading) {
          this.setButtonLoading(btn, false);
        }
      }, 900);
    };

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button, .btn");
        if (!btn || btn.disabled) return;
        const type = (btn.getAttribute("type") || "").toLowerCase();
        if (type === "submit" && btn.closest("form")) return;

        btn.dataset.btManualLoading = "1";
        this.setButtonLoading(btn, true);
        delete btn.dataset.btManualLoading;
        releaseSoon(btn);
      },
      true
    );

    document.addEventListener(
      "submit",
      (e) => {
        const form = e.target;
        if (!form || !form.querySelector) return;
        const submitBtn =
          (e.submitter && e.submitter.closest("button, .btn")) ||
          form.querySelector("button[type='submit'], input[type='submit'], .btn");
        if (!submitBtn) return;

        submitBtn.dataset.btManualLoading = "1";
        this.setButtonLoading(submitBtn, true);
        delete submitBtn.dataset.btManualLoading;
        releaseSoon(submitBtn);
      },
      true
    );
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
        <button type="button" class="mobile-menu-toggle" id="mobile-menu-btn" aria-expanded="false" aria-label="Open menu">${this.renderMobileMenuToggleContent(false)}</button>
        <a href="index.html" class="brand-logo-link" aria-label="Bookish Talents Home">
          ${this.renderBrandLogo(this.HEADER_LOGO_URL, "", "")}
        </a>
        <span class="nav-mobile-spacer" aria-hidden="true"></span>
        <ul class="nav-links" id="nav-links-list">
          <li class="mobile-drawer-header">
            <a href="index.html" class="brand-logo-link mobile-drawer-logo" aria-label="Bookish Talents Home">
              ${this.renderBrandLogo(this.HEADER_LOGO_URL, "", "")}
            </a>
            <button type="button" class="mobile-drawer-close" id="mobile-drawer-close-btn" aria-label="Close menu">&times;</button>
          </li>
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
    const closeDrawerBtn = document.getElementById("mobile-drawer-close-btn");
    const navList = document.getElementById("nav-links-list");
    if (menuBtn && navList) {
      let savedScrollY = 0;

      const unlockPageScroll = () => {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.width = "";
      };

      const setMenuState = (open) => {
        navList.classList.toggle("open", open);
        menuBtn.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menuBtn.innerHTML = this.renderMobileMenuToggleContent(open);

        if (open) {
          savedScrollY = window.scrollY || window.pageYOffset || 0;
          document.documentElement.style.overflow = "hidden";
          document.body.style.overflow = "hidden";
          document.body.style.position = "fixed";
          document.body.style.top = `-${savedScrollY}px`;
          document.body.style.width = "100%";
        } else {
          unlockPageScroll();
          if (savedScrollY) {
            window.scrollTo(0, savedScrollY);
            savedScrollY = 0;
          }
          navList.querySelectorAll(".nav-dropdown.open").forEach((dropdown) => {
            dropdown.classList.remove("open");
            const trigger = dropdown.querySelector(".nav-dropdown-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
          });
        }
      };

      setMenuState(false);

      menuBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const nextOpen = !navList.classList.contains("open");
        setMenuState(nextOpen);
      });

      if (closeDrawerBtn) {
        closeDrawerBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          setMenuState(false);
        });
      }

      navList.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          unlockPageScroll();
          navList.classList.remove("open");
        });
      });

      window.addEventListener("hashchange", () => setMenuState(false));
      window.addEventListener("pagehide", () => setMenuState(false));
    }

    const logoutBtn = document.getElementById("bt-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.width = "";
        await this.runWithLoading(logoutBtn, async () => {
          try {
            await BT_API.request("logout", {});
          } catch (e) {}
          BT_API.clearSession();
          window.location.href = "index.html";
        }, "Logging out...");
      });
    }

    this.initDashboardSidebarToggle();
  },

  initDashboardSidebarToggle() {
    const shell = document.querySelector(".dashboard-shell");
    const sidebar = shell ? shell.querySelector(".dashboard-sidebar") : null;
    if (!shell || !sidebar) return;

    let toggleBtn = document.getElementById("bt-dash-sidebar-toggle");
    let backdrop = document.getElementById("bt-dash-sidebar-backdrop");

    if (!toggleBtn) {
      toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.id = "bt-dash-sidebar-toggle";
      toggleBtn.className = "dash-sidebar-toggle";
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.setAttribute("aria-label", "Toggle dashboard menu");
      toggleBtn.innerHTML = `
        <span class="dash-toggle-lines" aria-hidden="true">
          <span></span><span></span><span></span>
        </span>
        <span>Sections</span>
      `;
      shell.insertBefore(toggleBtn, shell.firstChild);
    }

    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "bt-dash-sidebar-backdrop";
      backdrop.className = "dash-sidebar-backdrop";
      shell.insertBefore(backdrop, sidebar);
    }

    const setOpen = (open) => {
      sidebar.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      toggleBtn.classList.toggle("is-open", open);
      toggleBtn.setAttribute("aria-expanded", String(open));
      toggleBtn.setAttribute("aria-label", open ? "Close dashboard menu" : "Open dashboard menu");
    };

    if (!toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = "1";
      toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setOpen(!sidebar.classList.contains("is-open"));
      });
    }

    if (!backdrop.dataset.bound) {
      backdrop.dataset.bound = "1";
      backdrop.addEventListener("click", () => setOpen(false));
    }

    sidebar.querySelectorAll(".sidebar-nav-btn, a").forEach((el) => {
      if (el.dataset.dashCloseBound) return;
      el.dataset.dashCloseBound = "1";
      el.addEventListener("click", () => {
        if (window.innerWidth <= 1024) {
          setOpen(false);
        }
      });
    });

    if (!this._dashSidebarResizeBound) {
      this._dashSidebarResizeBound = true;
      window.addEventListener("resize", () => {
        if (window.innerWidth > 1024) {
          setOpen(false);
        }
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
            <div style="margin-bottom: 0.85rem;">
              ${this.renderBrandLogo(this.FOOTER_LOGO_URL, "color: var(--color-warm-white);", "", "color: var(--color-charcoal);")}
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
        await this.runWithLoading(btn, async () => {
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
  BT_UI.applyFavicon();
  BT_UI.initGlobalButtonFeedback();
  BT_UI.renderNavbar();
  BT_UI.renderFooter();
});
