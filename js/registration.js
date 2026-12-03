/**
 * Bookish Talents — Author Registration (author-register.html)
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("author-register-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = form.querySelector("[name='fullName']").value.trim();
    const email = form.querySelector("[name='email']").value.trim();
    const password = form.querySelector("[name='password']").value;
    const confirmPassword = form.querySelector("[name='confirmPassword']").value;

    if (password !== confirmPassword) {
      BT_UI.toast("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      BT_UI.toast("Password must be at least 8 characters long.");
      return;
    }

    try {
      const session = await BT_API.request("registerAuthor", { fullName, email, password });
      BT_API.setSession(session);
      BT_UI.toast("Welcome to Bookish Talents!");
      window.location.href = "index.html";
    } catch (err) {
      BT_UI.toast(err.message);
    }
  });
});
