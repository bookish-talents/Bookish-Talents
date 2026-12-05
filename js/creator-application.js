/**
 * Bookish Talents — Creator Application (creator-application.html)
 */
function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

function isValidPortfolioInput(rawVal) {
  const val = String(rawVal || "").trim();
  if (!val) return false;
  const normalized = /^https?:\/\//i.test(val) ? val : `https://${val}`;
  return /^https?:\/\/([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}([\/?#].*)?$/.test(normalized);
}

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("creator-application-form");
  const catContainer = document.getElementById("app-service-categories");
  if (!form) return;

  try {
    const data = await BT_API.request("getCategories", { type: "Service" });
    const cats = data.categories || [];
    if (catContainer) {
      if (cats.length) {
        catContainer.innerHTML = cats.map((c) => `
          <label style="display:inline-flex; align-items:center; gap:0.4rem; margin-right:1rem; margin-bottom:0.4rem; font-weight:500;">
            <input type="checkbox" name="serviceCategories" value="${BT_UI.escapeHtml(c.CategoryName)}" />
            ${BT_UI.escapeHtml(c.CategoryName)}
          </label>
        `).join("");
      } else {
        catContainer.innerHTML = `<p style="font-size:0.9rem; opacity:0.75; margin:0;">Categories will be reviewed from your services description.</p>`;
      }
    }
  } catch (e) {}

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
    const selectedCats = [...form.querySelectorAll("input[name='serviceCategories']:checked")].map((cb) => cb.value);
    const email = form.querySelector("[name='email']").value.trim();
    const portfolioUrl = form.querySelector("[name='portfolioUrl']").value.trim();

    if (!isValidEmailFormat(email)) {
      BT_UI.toast("Please enter a valid email address.");
      return;
    }

    if (!isValidPortfolioInput(portfolioUrl)) {
      BT_UI.toast("Please enter a valid portfolio or website URL (such as www.yourportfolio.com).");
      return;
    }

    const payload = {
      applicantName: form.querySelector("[name='applicantName']").value.trim(),
      email,
      usernamePreference: form.querySelector("[name='usernamePreference']").value.trim(),
      introduction: form.querySelector("[name='introduction']").value.trim(),
      servicesOffered: form.querySelector("[name='servicesOffered']").value.trim(),
      serviceCategories: selectedCats.join(", "),
      portfolioUrl,
      instagram: form.querySelector("[name='instagram']").value.trim(),
      additionalInformation: form.querySelector("[name='additionalInformation']").value.trim()
    };

    if (submitBtn) {
      submitBtn.disabled = true;
    }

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
      if (submitBtn) {
        submitBtn.disabled = false;
      }
      BT_UI.toast(err.message);
    }
  });
});
