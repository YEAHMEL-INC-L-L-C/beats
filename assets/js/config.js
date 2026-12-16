/*
  SITE SETTINGS: the only file you need to edit to wire up links.
  Leave a value as "" and the site hides or falls back gracefully.
*/
window.SITE = {
  brand: "Seeing Sounds",
  artist: "YeahMel",

  // Where inquiries go, e.g. the business address you check daily
  contactEmail: "hello@yeahmel.com",

  // Checkout links (Payhip product pages). Paste the "Buy" link for each product.
  // "soon": the CHEATCODES page shows the launch list (email sign-up) instead of price and buy buttons.
  // Switch to "live" once cheatcodesUrl is set and the kit is on sale.
  cheatcodesStatus: "soon",
  cheatcodesWaitlistUrl: "https://app.yeahmel.com/api/cheatcodes/join",
  cheatcodesUrl: "",      // CHEATCODES full kit (paid)
  freeSamplerUrl: "",     // CHEATCODES Lite, $0 product (collects the email)
  cheatcodesPrice: "$19", // shown on the page; the real price lives in Payhip
  cheatcodesLaunchNote: "Launch price for the first 72 hours, then it goes up.",

  // Merch (Printful). Your Printful Quick Store link: every Buy button on merch.html goes here
  // unless data/merch-links.json gives a product its own link. While this is "", the MERCH
  // links in the menus stay hidden. Products, photos and prices come from Printful by
  // themselves (tools/printful_merch.py, run by the "Merch sync" workflow).
  merchStoreUrl: "https://yeahmel.printful.me/",
  merchShippingNote: "Printed to order and shipped by Printful, usually within 2 to 7 business days. US addresses only for now.",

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
