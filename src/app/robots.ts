import { siteUrl } from "@/components/site/seo";
import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/bag", "/order/", "/booking/"] }, sitemap: siteUrl("/sitemap.xml") };
}
