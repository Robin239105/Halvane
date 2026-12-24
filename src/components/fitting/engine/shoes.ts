import type { GarmentSpec } from "@/lib/garment";
import type { Figure } from "./figure";
import { clamp, curve, lerp, Mesh, smooth, TAU, type V3 } from "./math";

export type ShoeKind = NonNullable<GarmentSpec["shoe"]>;
/** pitch = how far the ball of the foot drops below the heel, sole = platform under everything. */
export const SHOE: Record<ShoeKind, { pitch: number; sole: number }> = {
  sneaker: { pitch: 0.006, sole: 0.026 }, boot: { pitch: 0.022, sole: 0.012 }, heel: { pitch: 0.07, sole: 0.006 }, loafer: { pitch: 0.012, sole: 0.01 }, sandal: { pitch: 0.012, sole: 0.014 },
};
export const shoeLift = (k?: ShoeKind) => (k ? SHOE[k].pitch + SHOE[k].sole : 0);

/** One foot, q = 0 at the heel, 1 at the toe. Rings stand across the foot. */
function footShape(F: Figure, side: number, pitch: number, pointed: number) {
  const k = F.shape === "women" ? 0.95 : 1.12, L = 0.15 * F.H, leg = F.pose.legs[side][2], turn = 0.13 * (side ? -1 : 1), z0 = leg[2] - 0.215 * L, x0 = leg[0] * (side ? -1 : 1);
  const w = curve([0, 0.04, 0.12, 0.25, 0.42, 0.6, 0.72, 0.86, 0.96, 1], [0.006, 0.02, 0.0275, 0.0285, 0.0285, 0.037, 0.0385, lerp(0.032, 0.024, pointed), lerp(0.018, 0.01, pointed), 0.003].map((v) => v * k));
  const h = curve([0, 0.05, 0.13, 0.22, 0.34, 0.5, 0.66, 0.8, 0.92, 1], [0.03, 0.055, 0.078, 0.088, 0.077, 0.055, 0.039, 0.028, 0.02, 0.008].map((v) => v * k));
  const base = (q: number) => -pitch * smooth(0.2, 0.7, q) + (pitch > 0.04 ? 0 : 0);
  const drift = (q: number) => 0.007 * k * smooth(0.45, 1, q); // toes lean to the big toe
  const place = (x: number, y: number, q: number, o: number[]) => {
    const z = q * L, xx = x - drift(q), c = Math.cos(turn), s = Math.sin(turn);
    o[0] = x0 + (xx * (side ? -1 : 1)) * c + (z - 0.2 * L) * s; o[1] = y; o[2] = z0 + 0.2 * L + (z - 0.2 * L) * c - xx * (side ? -1 : 1) * s;
  };
  return { w, h, base, place, L, k };
}
type Foot = ReturnType<typeof footShape>;

function skin(m: Mesh, f: Foot, side: number, e: number, opt: { q0?: number; q1?: number; keep?: (q: number, y: number, c: number) => number; flat?: number; toe?: number; edge?: number; hMul?: (q: number) => number } = {}) {
  const { q0 = 0, q1 = 1, flat = 0.5 } = opt;
  m.grid(36, 56, (i, j, o) => {
    const v = j / 56, q = lerp(q0, q1, (1 - Math.cos(v * Math.PI)) / 2), t = (i / 36) * TAU, c = Math.cos(t), s = Math.sin(t);
    const end = j === 0 || j === 56 ? 0.03 : 1, H = (f.h(q) + e) * (opt.hMul?.(q) ?? 1), W = (f.w(q) + e) * end, up = s > 0 ? Math.abs(s) ** 0.9 : Math.abs(s) ** flat, y = f.base(q) + H * (0.38 + (s > 0 ? 0.62 * up : -0.38 * up) * end);
    const qq = q + ((q - 0.5) * 2 * (e + (opt.toe ?? 0) * (q > 0.5 ? 1 : 0))) / f.L;
    f.place(Math.sign(c) * Math.abs(c) ** 0.82 * W * (s > 0 ? 1 - 0.12 * s : 1), y, qq, o);
    o[3] = t * 0.03; o[4] = q * f.L; o[6] = opt.keep?.(q, y - f.base(q), s) ?? 1;
  }, { closed: true, flip: !side, clip: !!opt.keep, edge: opt.edge });
}

/** Flat slab following the outline of the foot: soles, insoles, platforms. */
function sole(m: Mesh, f: Foot, side: number, e: number, top: number, thick: (q: number) => number, toe = 0) {
  const rows: [number, number][] = [[0.02, 1], [0.9, 1], [1, 0.9], [1.02, 0.5], [1, 0.08], [0.94, 0], [0.02, 0]];
  m.grid(72, rows.length - 1, (i, j, o) => {
    const t = (i / 72) * TAU, [k, d] = rows[j], q = 0.5 - 0.5 * Math.cos(t), s = Math.sign(Math.sin(t));
    const W = (f.w(q) + e) * Math.sqrt(Math.min(1, Math.abs(Math.sin(t)) / 0.4)), qq = q + ((q - 0.5) * 2 * (e + (q > 0.5 ? toe : 0))) / f.L;
    f.place(s * W * k, f.base(q) + top - thick(q) * d, lerp(q, qq, k), o);
    o[3] = t * 0.04; o[4] = d * 0.02;
  }, { closed: true, flip: !side });
}

export const bareFoot = (F: Figure, pitch: number, pointed = 0, shod = false) => (m: Mesh, sg: number) => { const side = sg > 0 ? 0 : 1; skin(m, footShape(F, side, pitch, pointed), side, shod ? -0.0035 : 0); };

export type ShoePart = { mesh: Mesh; mat: "leather" | "sole" | "fabric" | "metal"; tone?: "white" | "dark" };
export function buildShoes(F: Figure, kind: ShoeKind): ShoePart[] {
  const upper = new Mesh(), under = new Mesh(), trim = new Mesh(), { pitch, sole: th } = SHOE[kind], ground = -(pitch + th);
  for (const side of [0, 1]) {
    const f = footShape(F, side, pitch, kind === "heel" ? 0.8 : 0.15), k = f.k, L = F.legs[side], sg = side ? -1 : 1;
    const down = (q: number) => f.base(q) - ground;
    const shaft = (s0: number, s1: number, r: (s: number, t: number) => number, mesh = upper) => {
      const rows = [[0, 0], ...Array.from({ length: 22 }, (_, i) => [i / 21, 0]), [1.004, -0.0015], [1, -0.003], [0.8, -0.003]], q: V3 = [0, 0, 0];
      mesh.grid(36, rows.length - 1, (i, j, o) => {
        const [v, off] = rows[j], s = lerp(s0, s1, v), t = (i / 36) * TAU, c = Math.cos(t), z = Math.sin(t), e = r(s, t) + off;
        L.point(s, (F.legR.x(s) + e) * c, ((z > 0 ? F.legR.f(s) : F.legR.b(s)) + e) * z, q);
        o[0] = q[0] * sg; o[1] = q[1]; o[2] = q[2]; o[3] = t * 0.05; o[4] = s; o[5] = off < -0.002 ? 0.5 : 1;
      }, { closed: true, flip: !!side });
    };
    const heelBlock = (r: number, q: number, tip = r) => {
      const y0 = f.base(q) + 0.004, y1 = ground;
      under.grid(28, 9, (i, j, o) => {
        const v = clamp((j - 1) / 7), t = (i / 28) * TAU, e = j === 0 || j === 9 ? 0.01 : 1, w = lerp(r, tip, v ** 0.55) * e;
        f.place(Math.cos(t) * w, lerp(y0, y1, v), q + (Math.sin(t) * w * 1.08) / f.L + 0.05 * (tip < r ? -v * 0.35 : 0), o);
        o[3] = t * 0.02; o[4] = v * 0.05;
      }, { closed: true, flip: !side });
    };
    if (kind === "sneaker") {
      const top = curve([0, 0.1, 0.24, 0.36, 0.44, 0.5], [0.076, 0.071, 0.058, 0.068, 0.084, 0.2].map((v) => v * k));
      skin(upper, f, side, 0.006, { keep: (q, y) => top(q) - y, edge: 0.004, toe: 0.004, hMul: (q) => 1 + 0.12 * smooth(0.7, 0.95, q) });
      sole(under, f, side, 0.0105, 0.012, (q) => 0.012 + down(q) + 0.0, 0.005);
      // tongue and laces
      upper.grid(10, 10, (i, j, o) => { const u = i / 10 - 0.5, q = lerp(0.6, 0.3, j / 10); f.place(u * 0.036 * k, f.base(q) + f.h(q) + 0.0115 + 0.012 * smooth(0.45, 0.3, q) - 0.012 * u * u * 4, q, o); o[3] = u * 0.04; o[4] = q; }, { flip: !side });
      for (let n = 0; n < 5; n++) {
        const q = 0.4 + n * 0.048;
        trim.grid(12, 6, (i, j, o) => { const u = i / 12 - 0.5, t = (j / 6) * TAU; f.place(u * 0.05 * k, f.base(q) + f.h(q) + 0.0145 - 0.034 * u * u + Math.sin(t) * 0.002, q + (Math.cos(t) * 0.0034 + u * 0.004) / f.L, o); }, { flip: !!side });
      }
    } else if (kind === "boot") {
      skin(upper, f, side, 0.006, { toe: 0.006, hMul: (q) => 1 + 0.1 * smooth(0.7, 0.95, q) });
      const hi = F.legLen * 0.72;
      shaft(F.legLen + 0.012, hi, (s, t) => 0.008 + 0.005 * smooth(F.legLen - 0.05, hi, s) + 0.0016 * Math.sin(s * 150 + Math.sin(t) * 2) * smooth(F.legLen - 0.1, F.legLen - 0.02, s));
      sole(under, f, side, 0.0095, 0.004, () => 0.004 + th, 0.007);
      heelBlock(0.031 * k, 0.13);
    } else if (kind === "heel") {
      const top = curve([0, 0.08, 0.25, 0.45, 0.62, 0.7, 0.72], [0.06, 0.056, 0.036, 0.022, 0.0225, 0.03, 0.3].map((v) => v * k));
      skin(upper, f, side, 0.0028, { keep: (q, y) => top(q) - y, edge: 0.0025, toe: 0.014 });
      sole(under, f, side, 0.003, 0.001, () => 0.001 + th * 0.7, 0.014);
      heelBlock(0.0225 * k, 0.1, 0.0058);
    } else if (kind === "loafer") {
      const top = curve([0, 0.1, 0.3, 0.46, 0.52, 0.55], [0.06, 0.055, 0.042, 0.05, 0.062, 0.3].map((v) => v * k));
      skin(upper, f, side, 0.0045, { keep: (q, y) => top(q) - y, edge: 0.0035, toe: 0.005, hMul: (q) => 1 + 0.12 * smooth(0.7, 0.95, q) });
      sole(under, f, side, 0.0085, 0.003, () => 0.003 + th, 0.006);
      heelBlock(0.03 * k, 0.13);
      // saddle strap
      upper.grid(20, 8, (i, j, o) => { const u = (i / 20 - 0.5) * 2, q = 0.585 + 0.05 * (j / 8 - 0.5) * 2 * (1 + 0.35 * u * u), a = u * 1.42, e = 0.0075 - 0.003 * Math.abs(j / 4 - 1) ** 3; f.place(Math.sin(a) * (f.w(q) + e), f.base(q) + (f.h(q) + e) * (0.36 + 0.67 * Math.cos(a)), q, o); o[3] = u * 0.04; o[4] = q; }, { flip: !side });
    } else {
      sole(under, f, side, 0.006, 0.002, () => 0.002 + th + 0.0, 0.006);
      heelBlock(0.03 * k, 0.13);
      const strap = (q: number, half: number, slant: number) => upper.grid(24, 6, (i, j, o) => { const u = (i / 24 - 0.5) * 2, v = (j / 6 - 0.5) * 2, qq = q + half * v + slant * u, a = u * 1.75, e = 0.0042 - 0.0022 * Math.abs(v) ** 4; f.place(Math.sin(a) * (f.w(qq) + e), f.base(qq) + (f.h(qq) + e) * (0.4 + 0.62 * Math.cos(a)), qq, o); o[3] = u * 0.04; o[4] = v * 0.02; }, { flip: !side });
      strap(0.7, 0.05, 0.02); strap(0.52, 0.035, -0.02);
      // ankle strap
      shaft(F.legLen - 0.002, F.legLen - 0.015, () => 0.0035);
    }
  }
  const out: ShoePart[] = [{ mesh: upper, mat: kind === "sneaker" ? "fabric" : "leather" }, { mesh: under, mat: "sole", tone: kind === "sneaker" ? "white" : "dark" }];
  if (trim.idx.length) out.push({ mesh: trim, mat: "sole", tone: "white" });
  return out;
}
/** Extra room a trouser leg needs over a boot shaft. */
export const shoeLegClearance = (F: Figure, kind: ShoeKind | undefined, s: number) => (kind === "boot" && s > F.legLen * 0.7 ? 0.0145 : 0);
