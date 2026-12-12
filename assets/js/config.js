/*
  SITE SETTINGS: the only file you need to edit to wire up links.
  Leave a value as "" and the site hides or falls back gracefully.
*/
window.SITE = {
  brand: "Seeing Sounds",
  artist: "YeahMel",

  // Where inquiries go, e.g. the business address you check daily
  contactEmail: "",

  // Checkout links (Payhip product pages). Paste the "Buy" link for each product.
  cheatcodesUrl: "",      // CHEATCODES full kit (paid)
  freeSamplerUrl: "",     // CHEATCODES Lite, $0 product (collects the email)
  cheatcodesPrice: "$19", // shown on the page; the real price lives in Payhip
  cheatcodesLaunchNote: "Launch price for the first 72 hours, then it goes up.",

  // Services (optional). If empty, "Book" buttons open an email instead.
  fiverrUrl: "",

  // Social links (optional)
  instagram: "",
  youtube: "",
  tiktok: "",

  // Tracking IDs (optional). Leave blank to switch tracking off entirely.
  metaPixelId: "357292962807400",   // Meta Events Manager > Data sources > your Pixel ID (numbers only)
  ga4Id: ""          // Google Analytics 4 Measurement ID, looks like G-XXXXXXXXXX
};
