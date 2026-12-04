/**
 * Bookish Talents — Frontend Configuration
 * Replace API_BASE_URL with your deployed Google Apps Script Web App URL.
 */
window.BT_CONFIG = {
  API_BASE_URL: "https://script.google.com/macros/s/AKfycbxySvEUvug4O-mqSjY99caLZAKovagw2xOeOh5h8WatabvIy_VIzrseZrLm7O-5HU6JaQ/exec",
  APP_NAME: "Bookish Talents",
  FEATURED_PRICE: 10,
  FEATURED_CURRENCY: "USD",
  FEATURED_DURATION_DAYS: 30,
  MAX_IMAGES_PER_LISTING: 5,
  MAX_IMAGE_BYTES: 4 * 1024 * 1024,
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp"],

  CREATOR_PLANS: {
    Free: {
      tier: "Free",
      label: "Free Creator",
      monthlyPrice: 0,
      yearlyPrice: 0,
      currency: "USD",
      maxActiveServices: 5,
      unlimitedPremades: true,
      directoryPriority: 3,
      externalLinksVisibleToFreeAuthors: false,
      canRequestVerification: false,
      monthlyBidAllowance: 10
    },
    Super: {
      tier: "Super",
      label: "Super Creator",
      monthlyPrice: 6,
      yearlyPrice: 60,
      currency: "USD",
      maxActiveServices: 10,
      unlimitedPremades: true,
      directoryPriority: 2,
      externalLinksVisibleToFreeAuthors: false,
      canRequestVerification: true,
      monthlyBidAllowance: 30
    },
    Master: {
      tier: "Master",
      label: "Master Creator",
      monthlyPrice: 12,
      yearlyPrice: 120,
      currency: "USD",
      maxActiveServices: 30,
      unlimitedPremades: true,
      directoryPriority: 1,
      externalLinksVisibleToFreeAuthors: true,
      canRequestVerification: true,
      monthlyBidAllowance: 50
    }
  },

  AUTHOR_PLANS: {
    Free: {
      tier: "Free",
      label: "Free Author",
      monthlyPrice: 0,
      yearlyPrice: 0,
      currency: "USD",
      canAccessCreatorDirectory: false,
      canViewAllCreatorExternalLinks: false,
      canViewMasterCreatorExternalLinks: true,
      canInitiateMessaging: true,
      monthlyProjectAllowance: 3
    },
    Pro: {
      tier: "Pro",
      label: "Pro Author",
      monthlyPrice: 10,
      yearlyPrice: 99,
      currency: "USD",
      canAccessCreatorDirectory: true,
      canViewAllCreatorExternalLinks: true,
      canViewMasterCreatorExternalLinks: true,
      canInitiateMessaging: true,
      monthlyProjectAllowance: 10
    }
  },

  MEMBERSHIP_STATUSES: ["Active", "Expired", "Cancelled", "Pending payment"]
};
