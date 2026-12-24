import { deletePost } from "@/app/admin/_actions/content";
import { routeIdOrNew } from "@/app/admin/_lib/form";
import { POST } from "@/app/admin/_lib/labels";
import { PageHead, Status } from "@/components/admin/bits";
import { ActionButton } from "@/components/admin/form";
import { PostForm } from "@/components/admin/post-form";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Edit article" };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = routeIdOrNew((await params).id);
  const p = id ? db.select().from(schema.posts).where(eq(schema.posts.id, id)).get() : null;
  if (id && !p) notFound();
  return (
    <>
      <PageHead title={p ? "Edit article" : "Write article"} back={{ href: "/admin/journal", label: "All articles" }} note={p && <Status of={POST} value={p.status} />}>
        {p && <ActionButton action={deletePost} data={{ id: p.id }} variant="danger" confirm={{ title: `Delete "${p.title}"?`, body: "This cannot be undone. To hide it for now, save it as a draft.", yes: "Delete article", no: "Keep article" }}>Delete</ActionButton>}
      </PageHead>
      <PostForm post={p ? { id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt, body: p.body, image: p.image, status: p.status } : { id: null, title: "", slug: "", excerpt: "", body: "", image: "", status: "draft" }} />
    </>
  );
}
