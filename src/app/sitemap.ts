import { siteUrl } from "@/components/site/seo";
import { policies } from "@/content/legal";
import { db, schema } from "@/db";
import { activeProducts, allCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/shop", "/shop?for=women", "/shop?for=men", "/fitting-room", "/lookbook", "/services", "/book", "/journal", "/about", "/visit", "/contact", "/faq", "/size-guide"];
  return [
    ...pages.map((p) => ({ url: siteUrl(p) })),
    ...allCategories().map((c) => ({ url: siteUrl(`/shop/${c.slug}`) })),
    ...activeProducts().map((p) => ({ url: siteUrl(`/product/${p.slug}`), lastModified: p.createdAt, images: p.images.map((i) => siteUrl(i.url)) })),
    ...db.select().from(schema.services).where(eq(schema.services.active, true)).all().map((s) => ({ url: siteUrl(`/services/${s.slug}`) })),
    ...db.select().from(schema.posts).where(eq(schema.posts.status, "published")).all().map((p) => ({ url: siteUrl(`/journal/${p.slug}`), lastModified: p.publishedAt ?? undefined })),
    ...Object.keys(policies(getSettings())).map((k) => ({ url: siteUrl(`/legal/${k}`) })),
  ];
}
