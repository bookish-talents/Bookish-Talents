/**
 * Bookish Talents — Author Registration (author-register.html)
 */
function isValidAuthorEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("author-register-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
    const fullName = (form.querySelector("[name='fullName']")?.value || "").trim();
    const email = (form.querySelector("[name='email']")?.value || "").trim();
    const password = form.querySelector("[name='password']")?.value || "";
    const confirmPassword = form.querySelector("[name='confirmPassword']")?.value || "";

    if (!fullName) {
      BT_UI.toast("Please enter your full name.");
      return;
    }
    if (!isValidAuthorEmail(email)) {
      BT_UI.toast("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      BT_UI.toast("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      BT_UI.toast("Passwords do not match.");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
    }

    try {
      const session = await BT_API.request("registerAuthor", { fullName, email, password });
      BT_API.setSession(session);
      BT_UI.toast("Welcome to Bookish Talents!");
      window.location.href = "index.html";
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
      }
      BT_UI.toast(err.message);
    }
  });
});
