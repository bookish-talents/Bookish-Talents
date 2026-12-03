/**
 * Bookish Talents — Frontend Configuration
 * Replace API_BASE_URL with your deployed Google Apps Script Web App URL.
 */
window.BT_CONFIG = {
  API_BASE_URL: "https://script.google.com/macros/s/AKfycbxySvEUvug4O-mqSjY99caLZAKovagw2xOeOh5h8WatabvIy_VIzrseZrLm7O-5HU6JaQ/exec",
  APP_NAME: "Bookish Talents",
  SLOT_PACKAGES: [
    { name: "Starter", slots: 5, price: 15, currency: "USD", durationDays: 365 },
    { name: "Growth", slots: 10, price: 25, currency: "USD", durationDays: 365 },
    { name: "Studio", slots: 20, price: 45, currency: "USD", durationDays: 365 }
  ],
  FEATURED_PRICE: 10,
  FEATURED_DURATION_DAYS: 30,
  MAX_IMAGES_PER_LISTING: 5,
  MAX_IMAGE_BYTES: 4 * 1024 * 1024,
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp"]
};
