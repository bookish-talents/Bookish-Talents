/**
 * Bookish Talents — Creator Application (creator-application.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("creator-application-form");
  const catContainer = document.getElementById("app-service-categories");
  if (!form) return;

  try {
    const data = await BT_API.request("getCategories", { type: "Service" });
    const cats = data.categories || [];
    if (catContainer) {
      catContainer.innerHTML = cats.map((c) => `
        <label style="display:inline-flex; align-items:center; gap:0.4rem; margin-right:1rem; margin-bottom:0.4rem; font-weight:500;">
          <input type="checkbox" name="serviceCategories" value="${BT_UI.escapeHtml(c.CategoryName)}" />
          ${BT_UI.escapeHtml(c.CategoryName)}
        </label>
      `).join("");
    }
  } catch (e) {}

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const selectedCats = [...form.querySelectorAll("input[name='serviceCategories']:checked")].map((cb) => cb.value);
    const payload = {
      applicantName: form.querySelector("[name='applicantName']").value.trim(),
      email: form.querySelector("[name='email']").value.trim(),
      usernamePreference: form.querySelector("[name='usernamePreference']").value.trim(),
      introduction: form.querySelector("[name='introduction']").value.trim(),
      servicesOffered: form.querySelector("[name='servicesOffered']").value.trim(),
      serviceCategories: selectedCats.join(", "),
      portfolioUrl: form.querySelector("[name='portfolioUrl']").value.trim(),
      instagram: form.querySelector("[name='instagram']").value.trim(),
      additionalInformation: form.querySelector("[name='additionalInformation']").value.trim()
    };

    try {
      await BT_API.request("submitCreatorApplication", payload);
      form.innerHTML = `
        <div class="empty-state" style="background:var(--color-aqua);">
          <h2>Application Submitted!</h2>
          <p>Thank you for applying to join Bookish Talents. Our team reviews every creator application carefully and will email you once a decision has been made.</p>
          <a href="index.html" class="btn btn-pink">Return to Homepage</a>
        </div>
      `;
    } catch (err) {
      BT_UI.toast(err.message);
    }
  });
});
