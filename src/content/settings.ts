import type { Settings } from "@/lib/settings";

const open = { open: 600, close: 1140, closed: false };
export const DEFAULT_SETTINGS: Settings = {
  shopName: "Halvane",
  announcement: "Free delivery over $150. Free returns for 30 days.",
  email: "",
  phone: "",
  addressLine: "",
  city: "",
  postcode: "",
  country: "",
  currency: "USD",
  shippingCents: 900,
  freeShippingOverCents: 15000,
  returnDays: 30,
  instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/", pinterest: "https://www.pinterest.com/",
  hours: [{ open: 660, close: 1020, closed: false }, { ...open, closed: true }, open, open, { ...open, close: 1200 }, { ...open, close: 1200 }, open],
};
