"use client";
import { uploadImage } from "@/app/admin/_actions/uploads";
import { buttonClass } from "@/components/ui";
import { cx } from "@/lib/format";
import { Upload } from "lucide-react";
import { useId, useState } from "react";
import { Thumb } from "./bits";
import { useProblem } from "./form";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";

/** File button that uploads straight away and hands back addresses, one by one. */
export function UploadButton({ label, multiple, onAdd, describedBy }: { label: string; multiple?: boolean; onAdd: (url: string) => void; describedBy?: string }) {
  const id = useId();
  const [left, setLeft] = useState(0);
  const [problem, setProblem] = useState("");
  async function send(files: File[]) {
    setProblem("");
    setLeft(files.length);
    const problems: string[] = [];
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) problems.push(`${file.name}: over 10 MB.`);
      else {
        const fd = new FormData();
        fd.set("file", file);
        const r = await uploadImage(fd).catch(() => ({ url: undefined, problem: "The upload failed. Try again." }));
        if (r.url) onAdd(r.url); else problems.push(`${file.name}: ${r.problem}`);
      }
      setLeft((n) => n - 1);
    }
    setProblem(problems.join(" "));
  }
  return (
    <div>
      <input id={id} type="file" accept={ACCEPT} multiple={multiple} disabled={left > 0} className="peer sr-only" aria-describedby={describedBy}
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void send(files); }} />
      <label htmlFor={id} className={cx(buttonClass({ variant: "outline", size: "sm" }), "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-lacquer", left > 0 && "opacity-60")}>
        <Upload size={16} aria-hidden />{left > 0 ? `Uploading, ${left} left` : label}
      </label>
      <p role="alert" className={cx("text-sm font-medium text-bad", problem && "mt-2")}>{problem}</p>
    </div>
  );
}

/** One picture stored as a hidden field. */
export function ImageField({ name, label, value }: { name: string; label: string; value: string }) {
  const [url, setUrl] = useState(value);
  const error = useProblem(name);
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-center gap-4">
        <Thumb src={url} className="h-28 w-24" />
        <div className="flex flex-wrap items-start gap-2">
          <UploadButton label={url ? "Replace image" : "Upload image"} onAdd={setUrl} />
          {url && <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => setUrl("")}>Remove image</button>}
        </div>
      </div>
      {error && <p className="text-sm font-medium text-bad">{error}</p>}
    </fieldset>
  );
}
