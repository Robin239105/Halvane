export const siteUrl = (path = "/") => new URL(path, process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").toString();

export function JsonLd({ data }: { data: object }) {
  // Escaping "<" stops catalogue text from closing the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
export const crumbs = (items: [string, string][]) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: siteUrl(path) })),
});
