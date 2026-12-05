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

  ensureButterflyLoader() {
    if (!document.getElementById("bt-butterfly-loader-style") && document.head) {
      const style = document.createElement("style");
      style.id = "bt-butterfly-loader-style";
      style.textContent = `
        #bt-butterfly-loader {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          display: none;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(3px);
          -webkit-backdrop-filter: blur(3px);
          z-index: 9999;
          pointer-events: none;
        }
        #bt-butterfly-loader.active {
          display: flex;
        }
        .bt-bird-flight {
          display: flex;
          align-items: center;
          justify-content: center;
          animation: btBirdFlyPath 2.5s ease-in-out infinite;
        }
        .bt-bird-svg {
          width: 112px;
          height: 112px;
          overflow: visible;
          filter: drop-shadow(0 6px 14px rgba(41, 41, 41, 0.16));
        }
        .bt-bird-wing-flap {
          transform-box: fill-box;
          transform-origin: 78% 85%;
          animation: btWingFlapMotion 0.34s ease-in-out infinite alternate;
        }
        @keyframes btWingFlapMotion {
          0% { transform: rotate(-18deg) translateY(2px); }
          50% { transform: rotate(4deg) translateY(-1px); }
          100% { transform: rotate(28deg) translateY(-5px); }
        }
        @keyframes btBirdFlyPath {
          0%, 100% { transform: translate(12px, 4px) rotate(2deg); }
          25% { transform: translate(0px, -10px) rotate(-2deg); }
          50% { transform: translate(-14px, -4px) rotate(-1deg); }
          75% { transform: translate(-2px, 8px) rotate(2deg); }
        }
      `;
      document.head.appendChild(style);
    }

    let overlay = document.getElementById("bt-butterfly-loader");
    if (!overlay && document.body) {
      overlay = document.createElement("div");
      overlay.id = "bt-butterfly-loader";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML = `
        <div class="bt-bird-flight">
          <svg class="bt-bird-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="btHummingbirdBody" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#C8F0EF" />
                <stop offset="50%" stop-color="#E4D3FF" />
                <stop offset="100%" stop-color="#FFB9D5" />
              </linearGradient>
              <linearGradient id="btHummingbirdWing" x1="100%" y1="0%" x2="20%" y2="100%">
                <stop offset="0%" stop-color="#FFB9D5" />
                <stop offset="55%" stop-color="#E4D3FF" />
                <stop offset="100%" stop-color="#DDF404" />
              </linearGradient>
            </defs>

            <!-- Left-facing hummingbird body, slender beak, tail & perching foot -->
            <path
              d="M36 52 L8 45 L35 58 C38 69, 49 77, 63 77 L75 94 L79 91 L76 85 L81 84 L79 81 L74 81 L70 75 C78 70, 84 62, 87 54 L94 64 L96 61 L92 54 L97 53 L96 50 L90 50 L87 45 C82 37, 72 34, 62 37 C52 40, 44 45, 36 52 Z"
              fill="url(#btHummingbirdBody)"
              stroke="#292929"
              stroke-width="2"
              stroke-linejoin="round"
            />

            <!-- Eye -->
            <circle cx="46" cy="46" r="2.2" fill="#292929" />

            <!-- Flapping left-facing feathered wing -->
            <g class="bt-bird-wing-flap">
              <path
                d="M66 52 C60 36, 51 22, 39 12 C42 22, 43 29, 42 35 C36 28, 30 23, 24 20 C28 29, 31 36, 31 42 C26 37, 21 34, 17 33 C22 41, 26 47, 28 52 C38 56, 51 57, 66 52 Z"
                fill="url(#btHummingbirdWing)"
                stroke="#292929"
                stroke-width="2"
                stroke-linejoin="round"
              />
            </g>
          </svg>
        </div>
      `;
      document.body.appendChild(overlay);
    }
    return overlay;
  },

  setLoadingOverlay(isLoading) {
    const overlay = this.ensureButterflyLoader();
    if (!overlay) return;
    this._overlayCount = this._overlayCount || 0;
    if (isLoading) {
      this._overlayCount += 1;
      overlay.classList.add("active");
    } else {
      this._overlayCount = Math.max(0, this._overlayCount - 1);
      if (this._overlayCount === 0) {
        overlay.classList.remove("active");
      }
    }
  },

  setTopLoader(isLoading) {
    this.setLoadingOverlay(isLoading);
  },

  setButtonLoading(btn, isLoading, loadingText = "") {
    if (!btn) return;
    if (isLoading) {
      if (btn.dataset.btOrigDisabled === undefined) {
        btn.dataset.btOrigDisabled = btn.disabled ? "1" : "0";
        btn.dataset.btOrigText = btn.textContent;
      }
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      if (loadingText) {
        btn.textContent = loadingText;
      }
    } else {
      btn.removeAttribute("aria-busy");
      if (btn.dataset.btOrigDisabled !== undefined) {
        if (loadingText && btn.dataset.btOrigText !== undefined) {
          btn.textContent = btn.dataset.btOrigText;
        }
        btn.disabled = btn.dataset.btOrigDisabled === "1";
        delete btn.dataset.btOrigDisabled;
        delete btn.dataset.btOrigText;
      } else {
        btn.disabled = false;
      }
    }
  },

  clearLoadingStates() {
    document.querySelectorAll("button[aria-busy='true'], .btn[aria-busy='true']").forEach((btn) => {
      this.setButtonLoading(btn, false);
    });
    this._overlayCount = 0;
    const overlay = document.getElementById("bt-butterfly-loader");
    if (overlay) {
      overlay.classList.remove("active");
    }
  },

  clearAllButtonLoading() {
    this.clearLoadingStates();
  },

  async runWithLoading(btn, fn, loadingText = "") {
    this.setButtonLoading(btn, true, loadingText);
    this.setLoadingOverlay(true);
    try {
      return await fn();
    } finally {
      this.setButtonLoading(btn, false);
      this.setLoadingOverlay(false);
    }
  },

  initGlobalButtonFeedback() {
    if (this._loadingBound) return;
    this._loadingBound = true;

    document.addEventListener(
      "click",
      (e) => {
        const link = e.target.closest("a[href]");
        if (link && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          const href = link.getAttribute("href") || "";
          const target = link.getAttribute("target") || "";
          if (
            href &&
            !href.startsWith("#") &&
            !href.startsWith("mailto:") &&
            !href.startsWith("tel:") &&
            !href.startsWith("javascript:") &&
            target !== "_blank"
          ) {
            this.setLoadingOverlay(true);
          }
        }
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
        if (submitBtn) {
          this.setButtonLoading(submitBtn, true);
        }
        this.setLoadingOverlay(true);
      },
      true
    );

    window.addEventListener("beforeunload", () => {
      this.setLoadingOverlay(true);
    });

    window.addEventListener("pageshow", () => {
      this.clearLoadingStates();
    });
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

  renderNavDropdown(label, items, isActiveParent = false, extraClass = "") {
    const menuItemsHtml = items
      .map((item) => {
        if (item.type === "logout") {
          return `<li><button type="button" id="bt-logout-btn" class="nav-logout-btn">${this.escapeHtml(item.label)}</button></li>`;
        }
        return `<li><a href="${item.href}" class="${item.active ? "active" : ""}">${this.escapeHtml(item.label)}</a></li>`;
      })
      .join("");

    return `
      <li class="nav-dropdown ${extraClass}">
        <button type="button" class="nav-dropdown-trigger ${isActiveParent ? "active" : ""}" aria-expanded="false">
          ${label} &#9662;
        </button>
        <ul class="nav-dropdown-menu">
          ${menuItemsHtml}
        </ul>
      </li>
    `;
  },

  renderAboutDropdown(currentPath) {
    const isAboutPage = ["pricing.html", "faqs.html", "contact.html"].includes(currentPath);
    return this.renderNavDropdown(
      "About",
      [
        { label: "Pricing", href: "pricing.html", active: currentPath === "pricing.html" },
        { label: "FAQs", href: "faqs.html", active: currentPath === "faqs.html" },
        { label: "Contact", href: "contact.html", active: currentPath === "contact.html" }
      ],
      isAboutPage
    );
  },

  renderExploreDropdown(currentPath, includeAllProjects = false) {
    const explorePages = ["browse.html", "services.html", "creators.html"];
    const items = [
      { label: "Premades", href: "browse.html", active: currentPath === "browse.html" },
      { label: "Services", href: "services.html", active: currentPath === "services.html" },
      { label: "Creators List", href: "creators.html", active: currentPath === "creators.html" }
    ];
    if (includeAllProjects) {
      items.push({ label: "All Projects", href: "projects.html", active: currentPath === "projects.html" });
    }
    return this.renderNavDropdown("Explore", items, explorePages.includes(currentPath));
  },

  renderAccountDropdown(dashboardPage, isActivePage = false) {
    const accountIcon = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
      </svg>
      <span>My Account</span>
    `;

    return this.renderNavDropdown(
      accountIcon,
      [
        { label: "Dashboard", href: dashboardPage, active: false },
        { label: "Settings", href: `${dashboardPage}#settings`, active: false },
        { type: "logout", label: "Logout" }
      ],
      isActivePage,
      "nav-account-dropdown"
    );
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
        <li><a href="index.html" class="${isHome ? "active" : ""}">Home</a></li>
        <li><a href="browse.html" class="${currentPath === "browse.html" ? "active" : ""}">Browse Premades</a></li>
        <li><a href="services.html" class="${currentPath === "services.html" ? "active" : ""}">Hire Talents</a></li>
        <li><a href="projects.html" class="${currentPath === "projects.html" ? "active" : ""}">Find Projects</a></li>
        <li><a href="creators.html" class="${currentPath === "creators.html" ? "active" : ""}">Creators List</a></li>
        ${aboutDropdownHtml}
        <li><a href="login.html" class="nav-cta">Login / Register</a></li>
      `;
    } else if (role === "Creator") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? "active" : ""}">Home</a></li>
        ${this.renderExploreDropdown(currentPath, false)}
        <li><a href="projects.html" class="${currentPath === "projects.html" ? "active" : ""}">Find Projects</a></li>
        ${aboutDropdownHtml}
        ${this.renderAccountDropdown("creator-dashboard.html", currentPath === "creator-dashboard.html")}
      `;
    } else if (role === "Author") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? "active" : ""}">Home</a></li>
        ${this.renderExploreDropdown(currentPath, true)}
        ${aboutDropdownHtml}
        <li><a href="projects.html#post" class="${currentPath === "projects.html" ? "active" : ""}">Post a Project</a></li>
        ${this.renderAccountDropdown("author-dashboard.html", currentPath === "author-dashboard.html")}
      `;
    } else if (role === "Admin") {
      navItemsHtml = `
        <li><a href="index.html" class="${isHome ? "active" : ""}">Home</a></li>
        ${this.renderExploreDropdown(currentPath, false)}
        <li><a href="projects.html" class="${currentPath === "projects.html" ? "active" : ""}">Find Projects</a></li>
        ${aboutDropdownHtml}
        ${this.renderAccountDropdown("admin-dashboard.html", currentPath === "admin-dashboard.html")}
      `;
    }

    header.innerHTML = `
      <nav class="nav-bar" aria-label="Main Navigation">
        <a href="index.html" class="brand-logo-link" aria-label="Bookish Talents Home">
          ${this.renderBrandLogo(this.HEADER_LOGO_URL, "", "")}
        </a>
        <button type="button" class="mobile-menu-toggle" id="mobile-menu-btn" aria-expanded="false" aria-label="Open menu">Menu</button>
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
        header.querySelectorAll(".nav-dropdown.open").forEach((other) => {
          if (other !== dropdown) {
            other.classList.remove("open");
            const otherTrigger = other.querySelector(".nav-dropdown-trigger");
            if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
          }
        });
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
        menuBtn.innerHTML = open ? "&times;" : "Menu";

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
  },

  renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const session = BT_API.getSession();
    const role = session ? session.role : null;

    let quickLinksHtml = `
      <li><a href="login.html">Member Login</a></li>
      <li><a href="register.html">Join as Author</a></li>
      <li><a href="creator-application.html">Apply as Creator</a></li>
      <li><a href="search.html">Global Search</a></li>
    `;

    if (role === "Author") {
      quickLinksHtml = `
        <li><a href="author-dashboard.html#overview">Overview</a></li>
        <li><a href="author-dashboard.html#projects">My Projects</a></li>
        <li><a href="author-dashboard.html#wishlist">My Wishlist</a></li>
        <li><a href="author-dashboard.html#messages">My Messages</a></li>
        <li><a href="author-dashboard.html#settings">Account Settings</a></li>
      `;
    } else if (role === "Creator") {
      quickLinksHtml = `
        <li><a href="creator-dashboard.html#overview">Overview</a></li>
        <li><a href="creator-dashboard.html#premades">My Premades</a></li>
        <li><a href="creator-dashboard.html#services">My Services</a></li>
        <li><a href="creator-dashboard.html#messages">Author Messages</a></li>
        <li><a href="creator-dashboard.html#profile">Edit Creator Profile</a></li>
        <li><a href="creator-dashboard.html#verification">Profile Verification</a></li>
        <li><a href="creator-dashboard.html#slots">Get More Listing Slots</a></li>
        <li><a href="creator-dashboard.html#settings">Account Settings</a></li>
      `;
    } else if (role === "Admin") {
      quickLinksHtml = `
        <li><a href="admin-dashboard.html#overview">Overview</a></li>
        <li><a href="admin-dashboard.html#applications">Creator Applications</a></li>
        <li><a href="admin-dashboard.html#creators">Creators &amp; Tiers</a></li>
        <li><a href="admin-dashboard.html#upgrades">Membership Upgrades</a></li>
        <li><a href="admin-dashboard.html#verification">Verification</a></li>
        <li><a href="admin-dashboard.html#premades">Premade Listings</a></li>
        <li><a href="admin-dashboard.html#services">Service Listings</a></li>
        <li><a href="admin-dashboard.html#featured">Featured Requests</a></li>
        <li><a href="admin-dashboard.html#slots">Slot Purchases</a></li>
        <li><a href="admin-dashboard.html#authors">Authors &amp; Tiers</a></li>
        <li><a href="admin-dashboard.html#messages">Messages</a></li>
        <li><a href="admin-dashboard.html#categories">Categories</a></li>
        <li><a href="admin-dashboard.html#feed">Community Feed</a></li>
        <li><a href="admin-dashboard.html#log">Activity Log</a></li>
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
            <ul class="footer-links" style="margin-top: 0.85rem;">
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
          <div>
            <div class="footer-heading">Marketplace</div>
            <ul class="footer-links">
              <li><a href="browse.html">Browse Premades</a></li>
              <li><a href="services.html">Bookish Services</a></li>
              <li><a href="projects.html">Bid Projects</a></li>
              <li><a href="creators.html">Creators List</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-heading">Quick Links</div>
            <ul class="footer-links">
              ${quickLinksHtml}
            </ul>
          </div>
          <div>
            <div class="footer-heading">Info</div>
            <ul class="footer-links">
              <li><a href="pricing.html">Pricing</a></li>
              <li><a href="faqs.html">FAQs</a></li>
              <li><a href="contact.html">Contact</a></li>
              <li><a href="terms.html">Terms &amp; Conditions</a></li>
              <li><a href="privacy.html">Privacy Policy</a></li>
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

if (document.body) {
  BT_UI.ensureButterflyLoader();
}

document.addEventListener("DOMContentLoaded", () => {
  BT_UI.ensureButterflyLoader();
  BT_UI.applyFavicon();
  BT_UI.initGlobalButtonFeedback();
  BT_UI.renderNavbar();
  BT_UI.renderFooter();
});
