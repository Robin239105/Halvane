"use client";
import { Button } from "@/components/ui";
import { cx } from "@/lib/format";
import { DEFAULT_BODY, type BodyShape, type Measurements, type WornItem } from "@/lib/garment";
import { Canvas, useThree } from "@react-three/fiber";
import { Camera, Download, ImageUp, RotateCcw, ScanSearch, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { MeshBasicMaterial, NoToneMapping, type OrthographicCamera } from "three";
import { Studio } from "./dress-form-scene";
import { buildOutfit } from "./engine/garments";
import { materialFor } from "./engine/materials";
import { ease, openFinder, placeOn, standing, type Finder, type Placement } from "./engine/pose";

export type PhotoMirrorProps = { items: WornItem[]; shape: BodyShape; body?: Measurements; className?: string };
type Adjust = { x: number; y: number; size: number; turn: number };
type Status = "idle" | "loading" | "searching" | "found" | "nobody";
const NO_ADJUST: Adjust = { x: 0, y: 0, size: 1, turn: 0 };

// The figure is drawn into depth only: it hides the inside back of a collar without covering the person.
const hidden = new MeshBasicMaterial({ colorWrite: false });

function Clothes({ place, adjust, items, shape, body, live, shoot }: { place: Placement; adjust: Adjust; items: WornItem[]; shape: BodyShape; body: Measurements; live: boolean; shoot: { current: (() => HTMLCanvasElement) | null } }) {
  const { camera, size, gl, scene, invalidate } = useThree();
  const worn = useMemo(() => items.filter((i) => i.spec.type !== "shoes"), [items]);
  const outfit = useMemo(() => buildOutfit({ shape, body, items: worn, pose: place.pose, detail: live ? 0.5 : 0.9, bust: true }), [shape, body, worn, place, live]);
  useEffect(() => () => outfit.parts.forEach((p) => p.geo.dispose()), [outfit]);
  useEffect(() => { const c = camera as OrthographicCamera; c.position.set(0, 0, 5); c.zoom = size.height; c.updateProjectionMatrix(); invalidate(); }, [camera, size, invalidate]);
  useEffect(() => { shoot.current = () => { gl.render(scene, camera); return gl.domElement; }; }, [gl, scene, camera, shoot]);
  const { x, y, sx, sy, turn, joint } = place, k = adjust.size;
  return (
    <group position={[x + adjust.x, y + adjust.y, 0]} rotation-z={-turn - adjust.turn} scale={[sx * k, sy * k, ((sx + sy) / 2) * k]}>
      <group position-y={-joint}>{outfit.parts.map((p) => <mesh key={p.id} geometry={p.geo} material={p.id === "body" ? hidden : materialFor(p)} renderOrder={p.id === "body" ? -1 : 0} castShadow={p.id !== "body"} receiveShadow={p.id !== "body"} dispose={null} />)}</group>
    </group>
  );
}

const message = (e: unknown) => {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Your browser blocked the camera. Allow it in the address bar, or choose a photo instead.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "We could not find a camera on this device. Choose a photo instead.";
  if (name === "NotReadableError") return "Another app is using your camera. Close it and try again, or choose a photo.";
  return "The camera did not start. Try again, or choose a photo instead.";
};

export default function PhotoMirror({ items, shape, body = DEFAULT_BODY[shape], className }: PhotoMirrorProps) {
  const [media, setMedia] = useState<{ kind: "photo" | "live"; aspect: number } | null>(null), [status, setStatus] = useState<Status>("idle"), [error, setError] = useState("");
  const [place, setPlace] = useState<Placement | null>(null), [adjust, setAdjust] = useState(NO_ADJUST), [before, setBefore] = useState(false), [box, setBox] = useState({ w: 0, h: 0 }), [saved, setSaved] = useState(false);
  const stage = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), photo = useRef<HTMLCanvasElement>(null), file = useRef<HTMLInputElement>(null), still = useRef<HTMLCanvasElement | null>(null);
  const stream = useRef<MediaStream | null>(null), finder = useRef<Promise<Finder> | null>(null), job = useRef(0), shoot = useRef<(() => HTMLCanvasElement) | null>(null), drag = useRef<{ x: number; y: number } | null>(null);
  const live = media?.kind === "live", figure = useRef({ shape, body });
  useEffect(() => { figure.current = { shape, body }; }, [shape, body]);

  const getFinder = () => (finder.current ??= openFinder().catch((e) => { finder.current = null; throw e; }));
  const stopCamera = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; if (video.current) video.current.srcObject = null; }, []);
  const close = useCallback(() => { job.current++; stopCamera(); still.current = null; setMedia(null); setPlace(null); setStatus("idle"); setAdjust(NO_ADJUST); setBefore(false); setSaved(false); }, [stopCamera]);
  useEffect(() => () => { job.current++; stopCamera(); finder.current?.then((f) => f.close()).catch(() => {}); finder.current = null; }, [stopCamera]);

  // Fit the picture inside the mirror without cropping anyone's head off.
  const aspect = media?.aspect ?? 0;
  useEffect(() => {
    const el = stage.current; if (!el || !aspect) return;
    const o = new ResizeObserver(([e]) => { const { width, height } = e.contentRect, w = Math.min(width, height * aspect); setBox({ w: Math.floor(w), h: Math.floor(w / aspect) }); });
    o.observe(el); return () => o.disconnect();
  }, [aspect]);

  const find = async (c: HTMLCanvasElement) => {
    const id = ++job.current; setStatus("loading"); setAdjust(NO_ADJUST);
    try {
      const f = await getFinder(); if (job.current !== id) return; setStatus("searching"); await new Promise((r) => setTimeout(r, 30));
      const lm = await f.photo(c); if (job.current !== id) return;
      const p = lm && placeOn(lm, c.width / c.height, figure.current.shape, figure.current.body);
      setPlace(p || standing(figure.current.shape, figure.current.body)); setStatus(p ? "found" : "nobody");
    } catch { if (job.current === id) { setPlace(standing(figure.current.shape, figure.current.body)); setStatus("nobody"); setError("The body finder did not load, so place the clothes by hand: drag them, then set size and tilt."); } }
  };
  const openPhoto = async (f: File | undefined) => {
    if (!f) return; close(); setError("");
    if (!f.type.startsWith("image/") || f.type === "image/svg+xml") { setError("That file is not a photo. Choose a JPG, PNG or WebP."); return; }
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
      still.current = c; setMedia({ kind: "photo", aspect: c.width / c.height }); void find(c);
    } catch { setError("We could not open that photo. Some phones save HEIC files: export it as a JPG and try again."); }
  };
  useEffect(() => { const c = photo.current, s = still.current; if (media?.kind === "photo" && c && s) { c.width = s.width; c.height = s.height; c.getContext("2d")!.drawImage(s, 0, 0); } }, [media]);

  const openCamera = async () => {
    close(); setError(""); const id = ++job.current; setStatus("loading");
    if (!navigator.mediaDevices?.getUserMedia) { setStatus("idle"); setError("This browser cannot open the camera here. Choose a photo instead."); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      if (job.current !== id) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const { width = 4, height = 3 } = s.getVideoTracks()[0].getSettings(); setMedia({ kind: "live", aspect: width / height });
    } catch (e) { if (job.current === id) { setStatus("idle"); setError(message(e)); } }
  };
  // Live view: read a frame, find the body, ease the clothes towards it. Runs at most about 20 times a second.
  useEffect(() => {
    if (!live) return; const v = video.current!, id = job.current; v.srcObject = stream.current; void v.play().catch(() => {});
    let raf = 0, last = 0, lost = 0, seenAt: Placement | null = null, stop = false;
    const size = () => { if (v.videoWidth) setMedia((m) => (m && Math.abs(m.aspect - v.videoWidth / v.videoHeight) > 0.01 ? { ...m, aspect: v.videoWidth / v.videoHeight } : m)); };
    v.addEventListener("loadedmetadata", size);
    getFinder().then((f) => {
      if (stop || job.current !== id) return; setStatus("searching");
      const tick = (now: number) => {
        if (stop) return; raf = requestAnimationFrame(tick);
        if (now - last < 48 || v.readyState < 2 || document.hidden) return; last = now;
        const lm = f.video(v, now), p = lm && placeOn(lm, v.videoWidth / v.videoHeight, figure.current.shape, figure.current.body);
        if (p) { lost = 0; seenAt = ease(seenAt, p, 0.55); setPlace(seenAt); setStatus("found"); }
        else if (++lost > 25) { seenAt = null; setPlace(null); setStatus("nobody"); }
      };
      raf = requestAnimationFrame(tick);
    }).catch(() => { if (!stop) { setPlace(standing(figure.current.shape, figure.current.body)); setStatus("nobody"); setError("The body finder did not load, so place the clothes by hand."); } });
    return () => { stop = true; cancelAnimationFrame(raf); v.removeEventListener("loadedmetadata", size); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one loop per camera session
  }, [live]);

  const save = () => {
    const src = live ? video.current : still.current; if (!src || !media) return;
    const w = live ? video.current!.videoWidth : still.current!.width, h = live ? video.current!.videoHeight : still.current!.height, c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = w; c.height = h;
    if (live) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(src, 0, 0, w, h); if (!before && place && shoot.current) g.drawImage(shoot.current(), 0, 0, w, h);
    c.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "halvane-try-on.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setSaved(true); }, "image/png");
  };
  const nudge = (dx: number, dy: number) => setAdjust((a) => ({ ...a, x: a.x + (live ? -dx : dx), y: a.y + dy }));
  const move = (e: PointerEvent) => { if (!drag.current) return; nudge((e.clientX - drag.current.x) / box.h, -(e.clientY - drag.current.y) / box.h); drag.current = { x: e.clientX, y: e.clientY }; };
  const clothes = items.filter((i) => i.spec.type !== "shoes"), names = clothes.map((i) => i.name).join(", ");
  const note = error || { idle: "", loading: "Setting up the mirror. The first time takes a few seconds.", searching: live ? "Step back until we can see your head to your hips." : "Finding you in the photo.", found: saved ? "Saved to your downloads." : clothes.length ? "" : "Choose a piece to see it on you.", nobody: live ? "We cannot see you yet. Step back and face the camera in good light." : "We could not find a person in that photo. Try one taken from the front, or drag the clothes into place." }[status];

  const picker = <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" className="sr-only" tabIndex={-1} aria-label="Choose a photo of yourself" onChange={(e) => { void openPhoto(e.target.files?.[0]); e.target.value = ""; }} />;
  if (!media) return (
    <div className={cx("grid place-items-center overflow-y-auto p-5", className)}>{picker}
      <div className="grid w-full max-w-md justify-items-center gap-5 text-center">
        <h2 className="display text-3xl md:text-4xl">Try it on yourself</h2>
        <p className="text-soft">Stand facing the camera with your arms a little away from your sides. Show yourself from head to knees, or full length for trousers.</p>
        <div className="flex flex-wrap justify-center gap-2.5"><Button size="lg" onClick={() => file.current?.click()}><ImageUp className="size-5" aria-hidden />Choose a photo</Button><Button size="lg" variant="outline" onClick={openCamera} disabled={status === "loading"}><Camera className="size-5" aria-hidden />{status === "loading" ? "Opening" : "Use my camera"}</Button></div>
        <p role="status" className={cx("min-h-6 font-medium", error && "text-bad")}>{note}</p>
        <p className="border-t border-line pt-4 text-sm text-soft">Your photo stays on your device. Nothing is uploaded, and we keep no copy.</p>
      </div>
    </div>
  );
  return (
    <div className={cx("flex min-h-0 flex-col", className)}>{picker}
      <div ref={stage} className="relative grid min-h-0 flex-1 place-items-center overflow-hidden">
        <div className={cx("relative overflow-hidden bg-ink", live && "-scale-x-100", place && !before && "cursor-grab")} style={{ width: box.w, height: box.h, touchAction: place ? "none" : undefined }}
          role="group" tabIndex={0} aria-label={`${live ? "Live mirror" : "Your photo"}${before || !names ? "" : ` wearing ${names}`}. Drag, or use the arrow keys, to move the clothes.`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
          onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); nudge(d[0] * 0.008, d[1] * 0.008); } }}>
          {live ? <video ref={video} muted playsInline autoPlay className="absolute inset-0 size-full" /> : <canvas ref={photo} className="absolute inset-0 size-full" />}
          {place && box.w > 0 && <div className={cx("pointer-events-none absolute inset-0", before && "invisible")}>
            <Canvas orthographic frameloop="demand" dpr={[1, live ? 1.25 : 1.75]} camera={{ near: 0.1, far: 10, position: [0, 0, 5] }} gl={{ alpha: true, antialias: true, toneMapping: NoToneMapping }}>
              <Studio /><directionalLight position={[-1.5, 2.5, 4]} intensity={1.7} color="#fff6ee" />
              <Clothes place={place} adjust={adjust} items={items} shape={shape} body={body} live={live} shoot={shoot} />
            </Canvas>
          </div>}
        </div>
        {(status === "loading" || status === "searching") && <div className="absolute inset-x-0 bottom-4 grid place-items-center"><span className="size-7 animate-spin rounded-full border-3 border-white border-t-lacquer" aria-hidden /></div>}
      </div>
      <div className="grid gap-2 border-t border-line bg-white p-3">
        <p role="status" className={cx("text-sm font-medium empty:hidden", (error || status === "nobody") && "text-bad")}>{note}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-x-5">
          <Slide label="Size" min={0.7} max={1.4} step={0.01} value={adjust.size} text={`${Math.round(adjust.size * 100)}%`} onChange={(size) => setAdjust((a) => ({ ...a, size }))} />
          <Slide label="Tilt" min={-0.4} max={0.4} step={0.01} value={adjust.turn} text={`${Math.round((adjust.turn * 180) / Math.PI)} degrees`} onChange={(turn) => setAdjust((a) => ({ ...a, turn }))} />
          <div className="flex flex-wrap gap-1 max-sm:basis-full max-sm:justify-between sm:gap-1.5">
            <Button size="md" variant="quiet" className="px-3 max-sm:w-11 max-sm:px-0" onClick={() => setAdjust(NO_ADJUST)}><RotateCcw className="size-4" aria-hidden /><span className="max-sm:sr-only">Reset</span></Button>
            <Button size="md" variant={before ? "primary" : "outline"} className="px-3 max-sm:px-2.5" aria-pressed={before} onClick={() => setBefore(!before)}><ScanSearch className="size-4 max-sm:hidden" aria-hidden />Before</Button>
            <Button size="md" variant="outline" className="px-3 max-sm:px-2.5" onClick={save}><Download className="size-4 max-sm:hidden" aria-hidden /><span>Save<span className="max-sm:sr-only"> image</span></span></Button>
            <Button size="md" variant="quiet" className="px-3 max-sm:w-11 max-sm:px-0" onClick={() => (live ? close() : file.current?.click())}>{live ? <><X className="size-4" aria-hidden /><span className="max-sm:sr-only">Turn camera off</span></> : <><ImageUp className="size-4" aria-hidden /><span className="max-sm:sr-only">New photo</span></>}</Button>
            {!live && <Button size="md" variant="quiet" className="px-3 max-sm:w-11 max-sm:px-0" onClick={close}><X className="size-4" aria-hidden /><span className="max-sm:sr-only">Remove photo</span></Button>}
          </div>
        </div>
        <p className="text-xs text-soft">Stays on your device, nothing is uploaded. A guide to look and length, not an exact fit. Shoes only show on the figure.</p>
      </div>
    </div>
  );
}

function Slide({ label, value, text, onChange, ...p }: { label: string; value: number; text: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return <label className="flex min-w-28 flex-1 items-center gap-2 sm:min-w-36 sm:gap-3 text-sm font-semibold">{label}<input type="range" className="h-11 min-w-0 flex-1 accent-lacquer" value={value} aria-valuetext={text} onChange={(e) => onChange(+e.target.value)} {...p} /></label>;
}
