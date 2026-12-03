/**
 * Bookish Talents — Central API Client
 * Communicates exclusively with Google Apps Script Web App via JSON POST/GET.
 */
const BT_API = {
  getSession() {
    try {
      const raw = localStorage.getItem("bt_session");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt && new Date(parsed.expiresAt) < new Date()) {
        this.clearSession();
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  },

  setSession(sessionObj) {
    localStorage.setItem("bt_session", JSON.stringify(sessionObj));
  },

  clearSession() {
    localStorage.removeItem("bt_session");
  },

  setLoading(isLoading) {
    let bar = document.getElementById("bt-top-loader");
    if (!bar && document.body) {
      bar = document.createElement("div");
      bar.id = "bt-top-loader";
      document.body.appendChild(bar);
    }
    if (bar) {
      bar.classList.toggle("active", Boolean(isLoading));
    }
  },

  async request(action, payload = {}) {
    const url = window.BT_CONFIG.API_BASE_URL;
    if (!url || url.includes("REPLACE_WITH_YOUR_APPS_SCRIPT_DEPLOYMENT_ID")) {
      throw new Error("Apps Script Web App URL is not configured in js/config.js.");
    }

    const session = this.getSession();
    const body = {
      action,
      sessionToken: session ? session.sessionToken : "",
      payload
    };

    this.setLoading(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error(`Network error (${response.status})`);
      }

      const data = await response.json();
      if (!data.success) {
        if (data.code === "SESSION_EXPIRED" || data.code === "UNAUTHORIZED") {
          this.clearSession();
        }
        throw new Error(data.message || "Request failed");
      }
      return data.data;
    } finally {
      this.setLoading(false);
    }
  }
};
