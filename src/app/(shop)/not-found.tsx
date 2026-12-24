import { ButtonLink } from "@/components/ui";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return <div className="on-dark bg-ink grid min-h-[78vh] text-white"><div className="shell grid content-center justify-items-start gap-6"><h1 className="display max-w-[14ch] text-[clamp(2.8rem,9vw,8rem)]">This page is out of stock</h1><p className="text-lg">The page moved or never existed. The clothes are this way.</p><div className="flex flex-wrap gap-3"><ButtonLink href="/shop" variant="white" size="lg">Browse the rails</ButtonLink><ButtonLink href="/" variant="light" size="lg">Front door</ButtonLink></div></div></div>;
}
