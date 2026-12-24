import { DEFAULT_BODY, type BodyShape, type Measurements } from "@/lib/garment";
import type { NormalizedLandmark, PoseLandmarker } from "@mediapipe/tasks-vision";
import { makeFigure, type Joint, type Pose } from "./figure";
import { clamp, lerp, type V3 } from "./math";

// ---- on-device pose model ----------------------------------------------------------------------------------------------
/**
 * MediaPipe reports usage metrics (never images) to this host and offers no switch for it.
 * We promise shoppers that nothing leaves their device, so that one request is refused while the mirror is open.
 */
const METRICS = "https://odml.pa.googleapis.com/";
let holds = 0, original: typeof fetch | null = null;
function holdMetrics() {
  if (!holds++) {
    const real = (original = window.fetch);
    window.fetch = (input, init) => ((typeof input === "string" ? input : input instanceof URL ? input.href : input.url).startsWith(METRICS) ? Promise.reject(new TypeError("Metrics are switched off")) : real.call(window, input, init));
  }
  return () => { if (!--holds && original) { window.fetch = original; original = null; } };
}

export type Finder = { photo: (c: HTMLCanvasElement) => Promise<NormalizedLandmark[] | null>; video: (v: HTMLVideoElement, t: number) => NormalizedLandmark[] | null; close: () => void };
export async function openFinder(): Promise<Finder> {
  const release = holdMetrics();
  try {
    const { FilesetResolver, PoseLandmarker: Model } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/models/wasm");
    const make = (delegate: "GPU" | "CPU") => Model.createFromOptions(files, { baseOptions: { modelAssetPath: "/models/pose_landmarker_lite.task", delegate }, runningMode: "IMAGE", numPoses: 1 });
    const model: PoseLandmarker = await make("GPU").catch(() => make("CPU"));
    let mode: "IMAGE" | "VIDEO" = "IMAGE", closed = false;
    return {
      photo: async (c) => { if (mode !== "IMAGE") { await model.setOptions({ runningMode: "IMAGE" }); mode = "IMAGE"; } return model.detect(c).landmarks[0] ?? null; },
      video: (v, t) => { if (mode !== "VIDEO") { mode = "VIDEO"; void model.setOptions({ runningMode: "VIDEO" }); return null; } return model.detectForVideo(v, t).landmarks[0] ?? null; },
      close: () => { if (closed) return; closed = true; model.close(); setTimeout(release, 1000); },
    };
  } catch (e) { release(); throw e; }
}

// ---- landmarks to figure ----------------------------------------------------------------------------------------------
type P2 = [number, number];
/** Where the clothes sit in the picture. World units: picture height = 1, origin in the middle, y up. */
export type Placement = { x: number; y: number; sx: number; sy: number; turn: number; pose: Pose; joint: number };
const seen = (l: NormalizedLandmark | undefined, min = 0.45) => !!l && (l.visibility ?? 1) > min && l.x > -0.15 && l.x < 1.15 && l.y > -0.15 && l.y < 1.2;

/** A calm default stance, used before anyone is found and when a photo needs placing by hand. */
export function standing(shape: BodyShape, body: Measurements = DEFAULT_BODY[shape]): Placement {
  const f = makeFigure(shape, body), s = 0.86 / f.H; return { x: 0, y: 0.29, sx: s, sy: s, turn: 0, pose: f.pose, joint: f.joint[1] };
}

export function placeOn(lm: NormalizedLandmark[], aspect: number, shape: BodyShape, body: Measurements): Placement | null {
  if (!seen(lm[11]) || !seen(lm[12])) return null;
  const at = (i: number): P2 => [(lm[i].x - 0.5) * aspect, 0.5 - lm[i].y], mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const base = makeFigure(shape, body), { H, joint } = base, L = at(11), R = at(12), S = mid(L, R), hips = seen(lm[23], 0.3) && seen(lm[24], 0.3);
  // Facing away flips left and right; the clothes still hang the right way round.
  const flip = L[0] < R[0], width = Math.hypot(L[0] - R[0], L[1] - R[1]), hipY = 0.528 * H, torso = joint[1] - hipY;
  let turn: number, sy: number, sx = (width * 1.06) / (2 * joint[0]);
  if (hips) { const h = mid(at(23), at(24)), u: P2 = [S[0] - h[0], S[1] - h[1]]; turn = Math.atan2(u[0], u[1]); sy = Math.hypot(...u) / torso; }
  else { const d: P2 = flip ? [R[0] - L[0], R[1] - L[1]] : [L[0] - R[0], L[1] - R[1]]; turn = -Math.atan2(d[1], d[0]); sy = sx; }
  sx = clamp(sx, sy * 0.72, sy * 1.35);
  const c = Math.cos(turn), s = Math.sin(turn);
  const local = (i: number): P2 => { const p = at(i), x = p[0] - S[0], y = p[1] - S[1]; return [(x * c - y * s) / sx, (x * s + y * c) / sy + joint[1]]; };
  /** Bones that look short in the picture are pointing towards the camera. */
  const depth = (a: V3, p: P2, bone: number, dir: number): V3 => { const dx = p[0] - a[0], dy = p[1] - a[1], d = Math.hypot(dx, dy), k = d > bone * 1.12 ? (bone * 1.12) / d : 1; return [a[0] + dx * k, a[1] + dy * k, a[2] + dir * Math.sqrt(Math.max(0, (bone * 0.96) ** 2 - d * d)) * 0.85]; };
  const pose: Pose = { arms: [...base.pose.arms] as Pose["arms"], legs: [...base.pose.legs] as Pose["legs"] };
  for (const side of [0, 1]) {
    const sg = side ? -1 : 1, left = (side === 0) !== flip, ids = left ? [13, 15, 25, 27] : [14, 16, 26, 28], out = (p: P2): P2 => [p[0] * sg, p[1]];
    if (seen(lm[ids[0]])) {
      const e = depth(joint, out(local(ids[0])), 0.172 * H, 0.35), w = seen(lm[ids[1]], 0.3) ? depth(e, out(local(ids[1])), 0.146 * H, 1) : ([e[0] + (e[0] - joint[0]) * 0.8, e[1] + (e[1] - joint[1]) * 0.84, e[2]] as V3);
      pose.arms[side] = [joint, e, w];
    }
    const d = base.pose.legs[side];
    if (hips && seen(lm[ids[2]], 0.6)) {
      const hip: V3 = [d[0][0], hipY, 0], k = depth(hip, out(local(ids[2])), 0.256 * H, 0.6), a = seen(lm[ids[3]], 0.3) ? depth(k, out(local(ids[3])), 0.229 * H, -0.4) : ([k[0], k[1] - 0.229 * H, k[2] - 0.03] as V3);
      pose.legs[side] = [d[0], k, a] as Joint;
    }
  }
  return { x: S[0], y: S[1], sx, sy, turn, pose, joint: joint[1] };
}

/** Eases one placement towards the next so live video does not jitter. */
export function ease(a: Placement | null, b: Placement, k: number): Placement {
  if (!a) return b;
  const v = (p: V3, q: V3): V3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)], j = (p: Joint, q: Joint): Joint => [v(p[0], q[0]), v(p[1], q[1]), v(p[2], q[2])];
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k), turn: lerp(a.turn, b.turn, k), joint: b.joint, pose: { arms: [j(a.pose.arms[0], b.pose.arms[0]), j(a.pose.arms[1], b.pose.arms[1])], legs: [j(a.pose.legs[0], b.pose.legs[0]), j(a.pose.legs[1], b.pose.legs[1])] } };
}
