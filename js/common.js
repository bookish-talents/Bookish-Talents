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

  ensureLoaderOverlay() {
    const headTarget = document.head || document.documentElement;
    if (headTarget && !document.getElementById("bt-loader-overlay-style")) {
      const style = document.createElement("style");
      style.id = "bt-loader-overlay-style";
      style.textContent = `
        #bt-top-loader {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 4px;
          background: linear-gradient(90deg, #FFB9D5, #DDF404, #C8F0EF, #E4D3FF);
          z-index: 4100;
          display: none;
          pointer-events: none;
        }
        #bt-top-loader.active {
          display: block;
          animation: btTopBarPulse 1.2s ease-in-out infinite;
        }
        @keyframes btTopBarPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }

        #bt-hearts-loader {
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
          z-index: 4000;
          pointer-events: none;
        }
        #bt-hearts-loader.active {
          display: flex;
        }
        .bt-hearts-orbit {
          position: relative;
          width: 104px;
          height: 104px;
          animation: btHeartsSpin 1.9s linear infinite;
        }
        .bt-heart-node {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: flex-start;
          justify-content: center;
        }
        .bt-heart-node--1 { transform: rotate(0deg); }
        .bt-heart-node--2 { transform: rotate(90deg); }
        .bt-heart-node--3 { transform: rotate(180deg); }
        .bt-heart-node--4 { transform: rotate(270deg); }

        .bt-heart-svg {
          width: 24px;
          height: 24px;
          filter: drop-shadow(2px 2px 0 #292929);
          animation: btHeartPulse 0.95s ease-in-out infinite alternate;
        }
        @keyframes btHeartsSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes btHeartPulse {
          0% { transform: scale(0.92); }
          100% { transform: scale(1.1); }
        }
      `;
      headTarget.appendChild(style);
    }

    if (!document.body) return { topLoader: null, heartsLoader: null };

    const heartSvg = (fill) => `
      <svg class="bt-heart-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12 20.5 C12 20.5 3 14.3 3 8.2 C3 5.3 5.3 3 8.1 3 C9.9 3 11.4 3.9 12 5.3 C12.6 3.9 14.1 3 15.9 3 C18.7 3 21 5.3 21 8.2 C21 14.3 12 20.5 12 20.5 Z"
          fill="${fill}"
          stroke="#292929"
          stroke-width="2"
          stroke-linejoin="round"
        />
      </svg>
    `;

    let topLoader = document.getElementById("bt-top-loader");
    if (!topLoader) {
      topLoader = document.createElement("div");
      topLoader.id = "bt-top-loader";
      topLoader.setAttribute("aria-hidden", "true");
      document.body.appendChild(topLoader);
    }

    let heartsLoader = document.getElementById("bt-hearts-loader");
    if (!heartsLoader) {
      heartsLoader = document.createElement("div");
      heartsLoader.id = "bt-hearts-loader";
      heartsLoader.setAttribute("aria-hidden", "true");
      heartsLoader.innerHTML = `
        <div class="bt-hearts-orbit">
          <div class="bt-heart-node bt-heart-node--1">${heartSvg("#FFB9D5")}</div>
          <div class="bt-heart-node bt-heart-node--2">${heartSvg("#E4D3FF")}</div>
          <div class="bt-heart-node bt-heart-node--3">${heartSvg("#C8F0EF")}</div>
          <div class="bt-heart-node bt-heart-node--4">${heartSvg("#DDF404")}</div>
        </div>
      `;
      document.body.appendChild(heartsLoader);
    }

    return { topLoader, heartsLoader };
  },

  syncTopLoader() {
    this._activeRequestIds = this._activeRequestIds || new Set();
    const shouldShow = this._activeRequestIds.size > 0;
    const { topLoader, heartsLoader } = this.ensureLoaderOverlay();

    if (!topLoader || !heartsLoader) {
      if (shouldShow && !this._pendingBodySync) {
        this._pendingBodySync = true;
        document.addEventListener(
          "DOMContentLoaded",
          () => {
            this._pendingBodySync = false;
            this.syncTopLoader();
          },
          { once: true }
        );
      }
      return;
    }

    topLoader.classList.toggle("active", shouldShow);
    heartsLoader.classList.toggle("active", shouldShow);

    if (shouldShow) {
      clearTimeout(this._maxOverlayTimer);
      this._maxOverlayTimer = setTimeout(() => {
        this._activeRequestIds.clear();
        topLoader.classList.remove("active");
        heartsLoader.classList.remove("active");
      }, 6000);
    } else {
      clearTimeout(this._maxOverlayTimer);
    }
  },

  setRequestLoading(reqId, isLoading) {
    this._activeRequestIds = this._activeRequestIds || new Set();
    if (isLoading) {
      this._activeRequestIds.add(reqId);
      clearTimeout(this._settleTimer);
    } else {
      this._activeRequestIds.delete(reqId);
      clearTimeout(this._settleTimer);
      this._settleTimer = setTimeout(() => {
        if (this._activeRequestIds.size === 0) {
          this.syncTopLoader();
        }
      }, 120);
    }
    this.syncTopLoader();
  },

  bindApiLoadingBridge() {
    if (!this._fetchWrapped && typeof window.fetch === "function") {
      const origFetch = window.fetch.bind(window);
      this._fetchWrapped = true;
      window.fetch = async (input, init) => {
        const apiUrl = (window.BT_CONFIG && window.BT_CONFIG.API_BASE_URL) || "";
        const reqUrl = typeof input === "string" ? input : (input && input.url) || "";
        const isApiCall = Boolean(apiUrl && reqUrl.indexOf(apiUrl) === 0);
        const reqId = isApiCall ? `fetch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` : null;
        if (reqId) {
          BT_UI.setRequestLoading(reqId, true);
        }
        try {
          return await origFetch(input, init);
        } finally {
          if (reqId) {
            BT_UI.setRequestLoading(reqId, false);
          }
        }
      };
    }

    if (typeof BT_API !== "undefined" && BT_API) {
      if (typeof BT_API.request === "function" && !BT_API._btWrappedRequest) {
        const origRequest = BT_API.request.bind(BT_API);
        BT_API._btWrappedRequest = true;
        BT_API.request = async (action, payload = {}) => {
          const reqId = `api_${action}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          BT_UI.setRequestLoading(reqId, true);
          try {
            return await origRequest(action, payload);
          } finally {
            BT_UI.setRequestLoading(reqId, false);
            document.querySelectorAll(".btn.is-loading, button.is-loading").forEach((btn) => {
              BT_UI.setButtonLoading(btn, false);
            });
          }
        };
      }
    }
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

  clearAllButtonLoading() {
    document.querySelectorAll(".btn.is-loading, button.is-loading").forEach((btn) => {
      this.setButtonLoading(btn, false);
    });
    if (this._activeRequestIds) {
      this._activeRequestIds.clear();
    }
    clearTimeout(this._settleTimer);
    clearTimeout(this._maxOverlayTimer);
    this.syncTopLoader();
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

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button, .btn");
        if (!btn || btn.disabled) return;
        const type = (btn.getAttribute("type") || "").toLowerCase();
        if (type === "submit" && btn.closest("form")) return;
        if (btn.classList.contains("is-loading")) return;

        this.setButtonLoading(btn, true);
        setTimeout(() => {
          if (btn.classList.contains("is-loading")) {
            this.setButtonLoading(btn, false);
          }
        }, 4000);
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

        this.setButtonLoading(submitBtn, true);
        setTimeout(() => {
          if (submitBtn.classList.contains("is-loading")) {
            this.setButtonLoading(submitBtn, false);
          }
        }, 4000);
      },
      true
    );

    window.addEventListener("pageshow", () => {
      this.clearAllButtonLoading();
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
    if (includeAllProjects) {
      explorePages.push("projects.html");
    }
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
        ${this.renderExploreDropdown(currentPath, true)}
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

const _btEnsureBridge = () => {
  BT_UI.bindApiLoadingBridge();
};

_btEnsureBridge();
setTimeout(_btEnsureBridge, 0);

document.addEventListener("DOMContentLoaded", () => {
  _btEnsureBridge();
  BT_UI.ensureLoaderOverlay();
  BT_UI.applyFavicon();
  BT_UI.initGlobalButtonFeedback();
  BT_UI.renderNavbar();
  BT_UI.renderFooter();
});
