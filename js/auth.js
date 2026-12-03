/**
 * Bookish Talents — Login, Admin Login, Password Recovery & Creator Activation
 */
document.addEventListener("DOMContentLoaded", () => {
  // Member Login (Authors & Creators)
  const loginForm = document.getElementById("member-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = loginForm.querySelector("[name='email']").value.trim();
      const password = loginForm.querySelector("[name='password']").value;
      try {
        const session = await BT_API.request("login", { email, password, portal: "member" });
        BT_API.setSession(session);
        const redirect = BT_UI.getQueryParam("redirect");
        if (redirect) {
          window.location.href = redirect;
        } else {
          window.location.href = "index.html";
        }
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  }

  // Admin Login
  const adminLoginForm = document.getElementById("admin-login-form");
  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = adminLoginForm.querySelector("[name='email']").value.trim();
      const password = adminLoginForm.querySelector("[name='password']").value;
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
  }

  // Request Password Reset
  const resetReqForm = document.getElementById("password-reset-request-form");
  if (resetReqForm) {
    resetReqForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = resetReqForm.querySelector("[name='email']").value.trim();
      try {
        await BT_API.request("requestPasswordReset", { email });
        BT_UI.toast("If an account exists for that email, reset instructions have been sent.");
        resetReqForm.reset();
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  }

  // Complete Password Reset (when token param is present)
  const resetCompleteForm = document.getElementById("password-reset-complete-form");
  const resetToken = BT_UI.getQueryParam("resetToken");
  if (resetCompleteForm && resetToken) {
    resetCompleteForm.style.display = "block";
    resetCompleteForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newPassword = resetCompleteForm.querySelector("[name='newPassword']").value;
      const confirmPassword = resetCompleteForm.querySelector("[name='confirmPassword']").value;
      if (newPassword !== confirmPassword) {
        BT_UI.toast("Passwords do not match.");
        return;
      }
      try {
        await BT_API.request("resetPassword", { token: resetToken, newPassword });
        BT_UI.toast("Password updated! Please log in.");
        window.location.href = "login.html";
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  }

  // Creator Account Activation (activate-account.html)
  const activateForm = document.getElementById("activate-account-form");
  if (activateForm) {
    const tokenInput = activateForm.querySelector("[name='token']");
    const urlToken = BT_UI.getQueryParam("token");
    if (urlToken && tokenInput) tokenInput.value = urlToken;

    activateForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const token = tokenInput.value.trim();
      const password = activateForm.querySelector("[name='password']").value;
      const confirm = activateForm.querySelector("[name='confirmPassword']").value;
      if (password !== confirm) {
        BT_UI.toast("Passwords do not match.");
        return;
      }
      try {
        const session = await BT_API.request("activateCreatorAccount", { token, password });
        BT_API.setSession(session);
        BT_UI.toast("Account activated! Welcome to Bookish Talents.");
        window.location.href = "creator-dashboard.html";
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  }
});
