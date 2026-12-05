/**
 * Bookish Talents — Login, Admin Login, Password Recovery & Creator Activation
 */
async function withButtonLoading(button, loadingText, asyncFn) {
  const originalHtml = button ? button.innerHTML : "";
  if (button) {
    button.disabled = true;
    button.classList.add("is-loading");
    button.innerHTML = `<span class="bt-spinner"></span> ${BT_UI.escapeHtml(loadingText)}`;
  }
  try {
    return await asyncFn();
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove("is-loading");
      button.innerHTML = originalHtml;
    }
  }
}

function getSafeRedirectUrl(rawRedirect) {
  const value = String(rawRedirect || "").trim();
  if (!value) return "index.html";
  if (/^(https?:)?\/\//i.test(value) || value.includes(":")) {
    return "index.html";
  }
  return value;
}

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("member-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = loginForm.querySelector("button[type='submit']");
      const email = loginForm.querySelector("[name='email']").value.trim();
      const password = loginForm.querySelector("[name='password']").value;
      await withButtonLoading(submitBtn, "Signing in...", async () => {
        try {
          const session = await BT_API.request("login", { email, password, portal: "member" });
          BT_API.setSession(session);
          const redirect = BT_UI.getQueryParam("redirect");
          window.location.href = redirect ? getSafeRedirectUrl(redirect) : "index.html";
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  }

  const adminLoginForm = document.getElementById("admin-login-form");
  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = adminLoginForm.querySelector("button[type='submit']");
      const email = adminLoginForm.querySelector("[name='email']").value.trim();
      const password = adminLoginForm.querySelector("[name='password']").value;
      await withButtonLoading(submitBtn, "Authenticating...", async () => {
        try {
          const session = await BT_API.request("login", { email, password, portal: "admin" });
          if (session.role !== "Admin") {
            throw new Error("This login is restricted to platform administrators.");
          }
          BT_API.setSession(session);
          window.location.href = "admin-dashboard.html";
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  }

  const resetReqForm = document.getElementById("password-reset-request-form");
  if (resetReqForm) {
    resetReqForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = resetReqForm.querySelector("button[type='submit']");
      const email = resetReqForm.querySelector("[name='email']").value.trim();
      await withButtonLoading(submitBtn, "Sending link...", async () => {
        try {
          await BT_API.request("requestPasswordReset", { email });
          BT_UI.toast("If an account exists for that email, reset instructions have been sent.");
          resetReqForm.reset();
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  }

  const resetCompleteForm = document.getElementById("password-reset-complete-form");
  const resetToken = BT_UI.getQueryParam("resetToken");
  if (resetCompleteForm && resetToken) {
    resetCompleteForm.style.display = "block";
    resetCompleteForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = resetCompleteForm.querySelector("button[type='submit']");
      const newPassword = resetCompleteForm.querySelector("[name='newPassword']").value;
      const confirmPassword = resetCompleteForm.querySelector("[name='confirmPassword']").value;
      if (newPassword.length < 8) {
        BT_UI.toast("Password must be at least 8 characters.");
        return;
      }
      if (newPassword !== confirmPassword) {
        BT_UI.toast("Passwords do not match.");
        return;
      }
      await withButtonLoading(submitBtn, "Updating...", async () => {
        try {
          await BT_API.request("resetPassword", { token: resetToken, newPassword });
          BT_UI.toast("Password updated! Please log in.");
          window.location.href = "login.html";
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  }

  const activateForm = document.getElementById("activate-account-form");
  if (activateForm) {
    const tokenInput = activateForm.querySelector("[name='token']");
    const urlToken = BT_UI.getQueryParam("token");
    if (urlToken && tokenInput) tokenInput.value = urlToken;

    activateForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = activateForm.querySelector("button[type='submit']");
      const token = tokenInput.value.trim();
      const password = activateForm.querySelector("[name='password']").value;
      const confirm = activateForm.querySelector("[name='confirmPassword']").value;
      if (password.length < 8) {
        BT_UI.toast("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirm) {
        BT_UI.toast("Passwords do not match.");
        return;
      }
      await withButtonLoading(submitBtn, "Activating your studio...", async () => {
        try {
          const session = await BT_API.request("activateCreatorAccount", { token, password });
          BT_API.setSession(session);
          sessionStorage.setItem("BT_WELCOME_CREATOR_POPUP", "1");
          window.location.href = "creator-dashboard.html#profile";
        } catch (err) {
          BT_UI.toast(err.message);
        }
      });
    });
  }
});
