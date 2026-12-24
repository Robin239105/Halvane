import { ButtonLink } from "@/components/ui";

export default function PanelNotFound() {
  return (
    <div className="rounded-sm border border-line bg-white p-8">
      <h1 className="display text-2xl">Nothing here</h1>
      <p className="mt-3 mb-5 text-soft">It may have been deleted, or the link is wrong.</p>
      <ButtonLink href="/admin">Go to today</ButtonLink>
    </div>
  );
}
