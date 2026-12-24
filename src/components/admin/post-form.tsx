"use client";
import { savePost } from "@/app/admin/_actions/content";
import { useId, useState } from "react";
import { formSurface } from "./bits";
import { ActionForm, SaveBar, SelectField, TextArea, TextField } from "./form";
import { ImageField } from "./image-field";

type Post = { id: number | null; title: string; slug: string; excerpt: string; body: string; image: string; status: string };

/** Same rules as the shop: blank line = paragraph, "## " = heading, "- " = list item. */
function Preview({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b, i) => {
    if (b.startsWith("## ")) {
      const [head, ...rest] = b.split("\n");
      return <div key={i}><h3 className="text-xl font-semibold">{head.slice(3)}</h3>{rest.length > 0 && <Preview body={rest.join("\n")} />}</div>;
    }
    const lines = b.split("\n");
    if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc pl-5">{lines.map((l, n) => <li key={n}>{l.slice(2)}</li>)}</ul>;
    return <p key={i}>{b}</p>;
  });
}

export function PostForm({ post: p }: { post: Post }) {
  const [title, setTitle] = useState(p.title);
  const [body, setBody] = useState(p.body);
  const previewId = useId();
  return (
    <ActionForm action={savePost}>
      <input type="hidden" name="id" value={p.id ?? ""} />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className={`${formSurface} grid content-start gap-5 p-4 sm:p-6`}>
          <TextField label="Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required />
          <TextField label="Excerpt" name="excerpt" defaultValue={p.excerpt} maxLength={300} hint="Shown in the journal list and in search results." />
          <TextArea label="Article" name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={18} hint={'Leave a blank line between paragraphs. Start a line with "## " for a heading or "- " for a list.'} />
          <ImageField name="image" label="Cover image" value={p.image} />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField label="Status" name="status" defaultValue={p.status} options={[["draft", "Draft"], ["published", "Published"]]} />
            <TextField label="Web address" name="slug" defaultValue={p.slug} maxLength={140} hint={p.id ? "Changing this breaks saved links." : "Leave empty to make one from the title."} />
          </div>
        </div>
        <section aria-labelledby={previewId} className={`${formSurface} min-w-0 content-start p-4 sm:p-6`}>
          <h2 id={previewId} className="mb-4 border-b border-line pb-3 font-semibold">Preview</h2>
          <article className="grid max-w-prose gap-4 break-words">
            <p className="display text-3xl">{title || "Untitled"}</p>
            {body.trim() ? <Preview body={body} /> : <p className="text-soft">Start writing and it shows up here.</p>}
          </article>
        </section>
      </div>
      <SaveBar label="Save article" cancelHref="/admin/journal" />
    </ActionForm>
  );
}
