/**
 * Bookish Talents — Author Dashboard (author-dashboard.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const session = BT_API.getSession();
  if (!session || session.role !== "Author") {
    window.location.href = "login.html";
    return;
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
    try {
      await BT_API.request("changePassword", { currentPassword, newPassword });
      e.target.reset();
      BT_UI.toast("Password changed successfully.");
    } catch (err) {
      BT_UI.toast(err.message);
    }
  });
});
