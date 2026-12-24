import type { BodyShape, Measurements } from "@/lib/garment";
import { clamp, cross, curve, dot, lerp, Mesh, mix3, norm, smooth, sub, TAU, type V3, type Vert } from "./math";

/** Half sizes of one horizontal slice of the figure: a = side, f = front, b = back, n = squareness. */
export type Section = { a: number; f: number; b: number; cx: number; cz: number; n: number };
export const K = 420;

/** Slices of a torso or garment from the floor to the top of the neck. */
export class Table {
  a = new Float32Array(K + 1); f = new Float32Array(K + 1); b = new Float32Array(K + 1);
  cx = new Float32Array(K + 1); cz = new Float32Array(K + 1); n = new Float32Array(K + 1).fill(2);
  constructor(public top: number) {}
  y(i: number) { return (i / K) * this.top; }
  at(y: number, o: Section): Section {
    const q = clamp(y / this.top) * K, i = Math.min(K - 1, Math.floor(q)), t = q - i;
    o.a = lerp(this.a[i], this.a[i + 1], t); o.f = lerp(this.f[i], this.f[i + 1], t); o.b = lerp(this.b[i], this.b[i + 1], t);
    o.cx = lerp(this.cx[i], this.cx[i + 1], t); o.cz = lerp(this.cz[i], this.cz[i + 1], t); o.n = lerp(this.n[i], this.n[i + 1], t);
    return o;
  }
  copy() { const t = new Table(this.top); for (const k of ["a", "f", "b", "cx", "cz", "n"] as const) t[k].set(this[k]); return t; }
}
export const section = (): Section => ({ a: 0, f: 0, b: 0, cx: 0, cz: 0, n: 2 });

/** A limb is a bent centre line with a frame: o points away from the body, w points forward. Built for the +x side. */
export type Joint = [V3, V3, V3];
export type Pose = { arms: [Joint, Joint]; legs: [Joint, Joint] };
export class Limb {
  len: number; mid: number;
  private c: V3[] = []; private o: V3[] = []; private w: V3[] = [];
  private step: number;
  constructor(j: Joint, tail: number, bend = 0.05) {
    const d1 = norm(sub(j[1], j[0])), d2 = norm(sub(j[2], j[1]));
    this.mid = Math.hypot(...sub(j[1], j[0])); this.len = this.mid + Math.hypot(...sub(j[2], j[1]));
    const total = this.len + tail, M = 90; this.step = total / M;
    let p: V3 = [...j[0]];
    for (let i = 0; i <= M; i++) {
      const s = i * this.step, d = norm(mix3(d1, d2, smooth(this.mid - bend, this.mid + bend, s)));
      if (i) p = [p[0] + d[0] * this.step, p[1] + d[1] * this.step, p[2] + d[2] * this.step];
      const k = dot([0, 0, 1], d), w = norm(Math.abs(k) > 0.98 ? [0, 1, 0] : [-d[0] * k, -d[1] * k, 1 - d[2] * k]);
      this.c.push([...p]); this.w.push(w); this.o.push(norm(cross(w, d)));
    }
  }
  /** Point on a tube round the limb. t = 0 faces outward, a quarter turn faces forward. */
  point(s: number, x: number, z: number, out: V3): V3 {
    const M = this.c.length - 1, q = s / this.step, i = Math.max(0, Math.min(M - 1, Math.floor(q))), t = q - i;
    const e = clamp(t), c0 = this.c[i], c1 = this.c[i + 1], o0 = this.o[i], o1 = this.o[i + 1], w0 = this.w[i], w1 = this.w[i + 1];
    for (let k = 0; k < 3; k++) out[k] = lerp(c0[k], c1[k], t) + lerp(o0[k], o1[k], e) * x + lerp(w0[k], w1[k], e) * z;
    return out;
  }
}
type Radii = { x: (s: number) => number; f: (s: number) => number; b: (s: number) => number };

const unitPerimeter = (k: number, n: number) => {
  let L = 0, px = 1, pz = 0; const e = 2 / n;
  for (let i = 1; i <= 48; i++) { const t = (i / 48) * (Math.PI / 2), x = Math.cos(t) ** e, z = k * Math.sin(t) ** e; L += Math.hypot(x - px, z - pz); px = x; pz = z; }
  return L * 4;
};
/** Half width and half depth of a slice with a given circumference (metres) and depth to width ratio. */
const fromCirc = (c: number, k: number, n: number) => { const a = c / unitPerimeter(k, n); return { a, d: a * k }; };

export type Bump = { x: number; y: number; r: number; up: number; down: number; h: number; back: boolean };

/** Everything about the body that clothes need to know. Heights are metres from the soles. */
export type Figure = {
  shape: BodyShape; H: number; torso: Table; bumps: Bump[]; crotch: number; waist: number; hip: number; chest: number; armpit: number;
  joint: V3; shoulder: number; armR: Radii; legR: Radii; arms: [Limb, Limb]; legs: [Limb, Limb]; armLen: number; legLen: number; limb: number; leg: number; pose: Pose;
};

const sec = section();
export const lift = (H: number, y: number) => smooth(0.79 * H, 0.835 * H, y) * (1 - smooth(0.85 * H, 0.868 * H, y));

export function bumpAt(b: Bump, x: number, y: number, draped: number) {
  const dx = Math.abs(x) - b.x, dy = y - b.y;
  const ex = draped && dx < 0 ? dx * (1 - draped) : dx, down = b.down * (1 + draped * 2.2);
  const k = ex * ex / (b.r * b.r) + dy * dy / (dy > 0 ? b.up * b.up : down * down);
  return k > 9 ? 0 : b.h * Math.exp(-k);
}

/** Torso surface point at slice angle t and height y, pushed out by `off`. */
export function torsoPoint(tab: Table, bumps: Bump[], H: number, t: number, y: number, off: number, draped: number, o: Vert | V3) {
  tab.at(y, sec);
  const c = Math.cos(t), s = Math.sin(t), e = 2 / sec.n;
  const x = (sec.a + off) * Math.sign(c) * Math.abs(c) ** e;
  let z = ((s > 0 ? sec.f : sec.b) + off) * Math.sign(s) * Math.abs(s) ** e;
  for (const b of bumps) if (b.back ? s < 0 : s > 0) z += bumpAt(b, x, y, draped) * smooth(0, 0.55, Math.abs(s)) * (b.back ? -1 : 1);
  o[0] = sec.cx + x; o[1] = y + off * 0.75 * lift(H, y); o[2] = sec.cz + z;
}

export function makeFigure(shape: BodyShape, m: Measurements, opt: { pose?: Pose; armOut?: number; heel?: boolean } = {}): Figure {
  const w = shape === "women", H = m.heightCm / 100, C = m.chestCm / 100, W = m.waistCm / 100, P = m.hipCm / 100;
  const chestY = (w ? 0.722 : 0.728) * H, waistY = (w ? 0.625 : 0.608) * H, hipY = (w ? 0.512 : 0.515) * H, crotch = 0.468 * H, armpit = 0.752 * H;
  const chest = fromCirc(C * (w ? 0.955 : 0.985), w ? 0.76 : 0.72, 2.3), waist = fromCirc(W, w ? 0.86 : 0.84, 2.08), hip = fromCirc(P * 0.985, w ? 0.74 : 0.76, 2.15);
  const grow = (C / (w ? 0.88 : 0.98)) ** 0.55;
  const shoulder = (w ? 0.0965 : 0.107) * H * lerp(1, grow, 0.55), limb = (w ? 0.85 : 1.12) * lerp(1, grow, 0.9) * (H / (w ? 1.7 : 1.82)) ** 0.4;
  const neck = (w ? 0.0262 : 0.0315) * H * lerp(1, grow, 0.3), nd = neck * 1.06;
  // u, half width, front, back, centre z, squareness
  const rows: number[][] = [
    [0.44, hip.a * 0.95, hip.d * 0.84, hip.d * 0.9, -0.004, 2.2],
    [0.468, hip.a * 0.985, hip.d * 0.92, hip.d * 0.95, -0.004, 2.25],
    [hipY / H, hip.a, hip.d * 0.98, hip.d * 1.0, -0.004, 2.25],
    [0.56, lerp(hip.a, waist.a, w ? 0.4 : 0.45), lerp(hip.d, waist.d, 0.42), lerp(hip.d, waist.d, 0.5) * 0.98, -0.001, 2.2],
    [waistY / H, waist.a, waist.d * 1.02, waist.d * 0.94, 0.004, 2.15],
    [0.672, lerp(waist.a, chest.a, 0.6), lerp(waist.d, chest.d, 0.62), lerp(waist.d, chest.d, 0.62), 0.003, 2.25],
    [chestY / H, chest.a, chest.d * 1.0, chest.d * 1.0, 0, 2.3],
    [0.762, lerp(chest.a, shoulder, 0.55), chest.d * 0.86, chest.d * 0.98, -0.006, 2.35],
    [0.79, shoulder * 1.0, chest.d * 0.66, chest.d * 0.86, -0.012, 2.3],
    [0.805, shoulder * 0.95, chest.d * 0.54, chest.d * 0.74, -0.014, 2.2],
    [0.816, shoulder * 0.8, chest.d * 0.47, chest.d * 0.66, -0.014, 2.1],
    [0.827, shoulder * 0.6, Math.max(chest.d * 0.42, nd * 0.95), chest.d * 0.6, -0.013, 2.0],
    [0.838, shoulder * 0.445, nd * 1.0, Math.max(chest.d * 0.52, nd), -0.01, 2.0],
    [0.852, neck * 1.14, nd * 0.98, nd * 1.08, -0.004, 2.0],
    [0.872, neck, nd * 0.97, nd, 0.003, 2.0],
    [0.9, neck * 0.98, nd * 0.97, nd, 0.011, 2.0],
  ];
  const u = rows.map((r) => r[0]), cols = [1, 2, 3, 4, 5].map((k) => curve(u, rows.map((r) => r[k])));
  const torso = new Table(0.9 * H);
  const bumps: Bump[] = w
    ? [
        { x: 0.043 * H, y: 0.716 * H, r: 0.052 * lerp(1, grow, 0.6), up: 0.05, down: 0.04, h: clamp(0.026 + (C - W - 0.18) * 0.12, 0.014, 0.045), back: false },
        { x: 0.04 * H, y: 0.497 * H, r: 0.062, up: 0.055, down: 0.04, h: 0.02, back: true },
      ]
    : [
        { x: 0.043 * H, y: 0.738 * H, r: 0.06, up: 0.05, down: 0.045, h: 0.012, back: false },
        { x: 0.04 * H, y: 0.5 * H, r: 0.06, up: 0.055, down: 0.04, h: 0.015, back: true },
      ];
  for (let i = 0; i <= K; i++) {
    const v = torso.y(i) / H;
    torso.a[i] = cols[0](v); torso.f[i] = cols[1](v); torso.b[i] = cols[2](v); torso.cz[i] = cols[3](v); torso.n[i] = cols[4](v);
  }

  // Legs start at the crotch, arms at the shoulder joint.
  const lg = (P / (w ? 0.96 : 0.98)) ** 0.7 * (H / (w ? 1.7 : 1.82)) ** 0.3 * (w ? 0.93 : 1.0), cx = hip.a * 0.985 * 0.5;
  const kneeY = 0.272 * H, ankleY = 0.043 * H;
  const jx = shoulder * (w ? 0.915 : 0.94), jy = 0.7945 * H;
  const out = opt.armOut ?? 0.13;
  const arm = (o: number, fwd: number): Joint => {
    const e: V3 = [jx + Math.sin(o) * 0.172 * H, jy - Math.cos(o) * 0.172 * H, -0.012 - 0.008];
    const o2 = o * 0.72;
    return [[jx, jy, -0.012], e, [e[0] + Math.sin(o2) * 0.146 * H, e[1] - Math.cos(o2) * 0.146 * H * Math.cos(fwd), e[2] + Math.sin(fwd) * 0.146 * H]];
  };
  const leg = (z: number): Joint => [[cx, crotch, -0.004], [lerp(cx, 0.047 * H, 0.7), kneeY, 0.008 + z], [0.044 * H, ankleY, -0.022 + z * 1.6]];
  const pose = opt.pose ?? { arms: [arm(out, 0.2), arm(out * 1.08, 0.3)], legs: [leg(0.004), leg(-0.004)] };
  // A photographed person's limbs set their own lengths; the figure uses standard ones.
  const reach = (js: Joint[]) => js.reduce((n, [a, b, c]) => n + Math.hypot(...sub(b, a)) + Math.hypot(...sub(c, b)), 0) / js.length;
  const legLen = opt.pose ? reach(opt.pose.legs) : crotch - ankleY, armLen = opt.pose ? reach(opt.pose.arms) : 0.318 * H;
  const rad = (keys: number[][], L: number, k: number): Radii => {
    const q = keys.map((r) => r[0] * L), g = (c: number) => curve(q, keys.map((r) => r[c] * k));
    return { x: g(1), f: g(2), b: g(3) };
  };
  const arms = pose.arms.map((j) => new Limb(j, 0.2)) as [Limb, Limb], legs = pose.legs.map((j) => new Limb(j, 0.12, 0.09)) as [Limb, Limb];
  const F: Figure = {
    shape, H, torso, bumps, crotch, waist: waistY, hip: hipY, chest: chestY, armpit, joint: [jx, jy, -0.012], shoulder, limb, leg: lg, pose, arms, legs, armLen, legLen,
    armR: rad([[0, 0.047, 0.05, 0.05], [0.12, 0.0475, 0.051, 0.05], [0.3, 0.041, 0.044, 0.043], [0.52, 0.034, 0.036, 0.036], [0.62, 0.0345, 0.038, 0.036], [0.8, 0.028, 0.03, 0.029], [1, 0.021, 0.026, 0.024], [1.1, 0.02, 0.027, 0.025]], armLen, limb),
    legR: rad([[0, 0.093, 0.09, 0.1], [0.12, 0.088, 0.09, 0.095], [0.25, 0.076, 0.083, 0.083], [0.4, 0.058, 0.065, 0.062], [0.47, 0.053, 0.058, 0.053], [0.55, 0.0495, 0.05, 0.053], [0.68, 0.0515, 0.045, 0.067], [0.84, 0.038, 0.036, 0.046], [1, 0.0295, 0.033, 0.036], [1.1, 0.03, 0.034, 0.036]], legLen, lg),
  };
  // Below the crotch the table stores the outline round both legs, which is what skirts and coats have to clear.
  const top = Math.round((crotch / torso.top) * K), L = section(), p: V3 = [0, 0, 0];
  const lo = new Float32Array(top + 1).fill(9), hi = new Float32Array(top + 1).fill(-9), fr = new Float32Array(top + 1).fill(-9), bk = new Float32Array(top + 1).fill(9);
  for (const side of [0, 1]) for (let q = 0; q <= 400; q++) {
    const s = (q / 400) * (legs[side].len + 0.05), sg = side ? -1 : 1;
    const i = clamp(Math.round((legs[side].point(s, 0, 0, p)[1] / torso.top) * K), 0, top), x = p[0] * sg, r = F.legR.x(s);
    lo[i] = Math.min(lo[i], x - r); hi[i] = Math.max(hi[i], x + r); fr[i] = Math.max(fr[i], p[2] + F.legR.f(s)); bk[i] = Math.min(bk[i], p[2] - F.legR.b(s));
  }
  torso.at(crotch, L);
  for (let i = top; i >= 0; i--) {
    if (hi[i] < -8) { if (i === top) { lo[i] = -L.a; hi[i] = L.a; fr[i] = L.cz + L.f; bk[i] = L.cz - L.b; } else { lo[i] = lo[i + 1]; hi[i] = hi[i + 1]; fr[i] = fr[i + 1]; bk[i] = bk[i + 1]; } }
    const t = smooth(crotch, crotch - 0.08, torso.y(i)), cx = (hi[i] + lo[i]) / 2;
    torso.a[i] = lerp(L.a, (hi[i] - lo[i]) / 2, t); torso.cx[i] = cx * t; torso.cz[i] = L.cz;
    torso.f[i] = lerp(L.f, fr[i] - L.cz, t); torso.b[i] = lerp(L.b, L.cz - bk[i], t); torso.n[i] = lerp(L.n, 2.7, t);
  }
  return F;
}

/** Shoulder end of an arm or sleeve: the loop where it meets the torso surface. */
export type Armhole = { top: number; bottom: number; x: number };
export function armholePoint(tab: Table, bumps: Bump[], H: number, h: Armhole, phi: number, off: number, draped: number, side: number, o: V3) {
  const c = (1 + Math.cos(phi)) / 2, y = lerp(h.bottom, h.top, c);
  tab.at(y, sec);
  const a = sec.a, n = sec.n, e = smooth(0, 1, c), under = tab.at(h.bottom, sec).a;
  const x = Math.min(lerp(under, h.x, e) - 0.012 * Math.sin(phi) ** 2, a * 0.99995);
  const t = Math.acos(clamp((x / a) ** (n / 2), 0, 1)) * (Math.sin(phi) >= 0 ? 1 : -1);
  torsoPoint(tab, bumps, H, side > 0 ? t : Math.PI - t, y, off, draped, o);
}
export const findY = (tab: Table, a: number, lo: number, hi: number) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (tab.at(m, sec).a > a) lo = m; else hi = m; } return (lo + hi) / 2; };

/** The figure itself: torso and legs as one welded skin, plus arms, hands, feet and an egg head. */
export function buildBody(F: Figure, foot: (m: Mesh, side: number) => void, detail = 1, bust = false) {
  const m = new Mesh(), N = Math.round(26 * detail) * 4, { H, torso, bumps } = F;
  const o3: V3 = [0, 0, 0];
  const R = Math.round(84 * detail), ys = arcRows(torso, F.crotch, 0.895 * H, R);
  const rings = m.grid(N, R, (i, j, o) => { const t = (i / N) * TAU; torsoPoint(torso, bumps, H, t, ys[j], 0, 0, o); o[3] = t * 0.15; o[4] = ys[j]; }, { closed: true });
  const legRows = Math.round(64 * detail);
  if (!bust) splitLegs(m, F, rings[0], N, { rows: Array.from({ length: legRows + 1 }, (_, j) => ({ s: (j / legRows) * (F.legLen + 0.01) })), r: (s, t) => [F.legR.x(s), Math.sin(t) > 0 ? F.legR.f(s) : F.legR.b(s)], gap: 0, blend: 0.15 * H });
  for (const side of [0, 1]) {
    const sg = side ? -1 : 1, L = F.arms[side], hole = bodyArmhole(F), n = Math.round(32 * detail), rows = Math.round(60 * detail);
    tube(m, F, L, side, n, rows, hole, (s) => [F.armR.x(s), F.armR.f(s), F.armR.b(s)], F.armLen + 0.01, (phi, o) => armholePoint(torso, bumps, H, hole, phi, -0.0015, 0, sg, o));
    // Hand: a calm paddle, thumb forward, like a display hand.
    const h = 0.102 * H, k = F.limb * 0.92;
    const hx = curve([0, 0.12, 0.35, 0.6, 0.85, 1], [0.0205, 0.018, 0.0165, 0.013, 0.0095, 0.004].map((v) => v * k)), hz = curve([0, 0.12, 0.3, 0.5, 0.8, 0.95, 1], [0.0245, 0.028, 0.037, 0.0385, 0.03, 0.018, 0.006].map((v) => v * k));
    m.grid(24, 26, (i, j, o) => {
      const v = Math.sin(((j / 26) * Math.PI) / 2), t = (i / 24) * TAU, c = Math.cos(t), z = Math.sin(t);
      L.point(F.armLen + v * h, hx(v) * c - 0.012 * v * v, hz(v) * z + 0.004 * v, o3);
      o[0] = o3[0] * sg; o[1] = o3[1]; o[2] = o3[2]; o[3] = t * 0.03; o[4] = v * h;
    }, { closed: true, flip: !side });
    m.grid(14, 14, (i, j, o) => {
      const v = j / 14, t = (i / 14) * TAU, r = 0.0105 * k * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.72) / 0.28) ** 2)) * (1 - 0.2 * v) + 0.0002;
      L.point(F.armLen + h * (0.12 + v * 0.44), r * Math.cos(t) - 0.004 - 0.008 * v, r * Math.sin(t) + k * lerp(0.016, 0.046, Math.sin(v * 1.5)), o3);
      o[0] = o3[0] * sg; o[1] = o3[1]; o[2] = o3[2]; o[3] = t * 0.02; o[4] = v * 0.05;
    }, { closed: true, flip: !side });
    if (!bust) foot(m, sg);
  }
  // Head: an egg, chin tucked slightly, no features.
  const hh = 0.0675 * H, hw = (F.shape === "women" ? 0.0425 : 0.0435) * H, hd = 0.0535 * H;
  m.grid(48, 40, (i, j, o) => {
    const t = (i / 48) * TAU, p = -Math.PI / 2 + (j / 40) * Math.PI, y = Math.sin(p), r = Math.cos(p) ** 0.94;
    const jaw = 1 - 0.17 * smooth(0.3, -1, y), z = Math.sin(t) * hd * r * lerp(1, 0.86, smooth(0.2, -1, y));
    o[0] = Math.cos(t) * hw * r * jaw; o[1] = 0.931 * H + y * hh; o[2] = 0.018 + z + 0.012 * smooth(0.2, -1, y); o[3] = t * 0.1; o[4] = y;
  }, { closed: true });
  return m.build();
}
export const bodyArmhole = (F: Figure): Armhole => { const x = F.shoulder * 0.9; return { x, bottom: F.armpit, top: findY(F.torso, x, F.armpit, 0.85 * F.H) }; };

/** Heights spaced evenly along the side silhouette, so the flat top of the shoulder gets as many rows as the flank. */
export function arcRows(tab: Table, y0: number, y1: number, rows: number) {
  const Q = 300, acc = [0], a = section(), b = section();
  for (let i = 1; i <= Q; i++) { const ya = lerp(y0, y1, (i - 1) / Q), yb = lerp(y0, y1, i / Q); tab.at(ya, a); tab.at(yb, b); acc[i] = acc[i - 1] + Math.hypot(yb - ya, (b.a - a.a) * 0.9); }
  const out: number[] = []; let k = 0;
  for (let j = 0; j <= rows; j++) { const d = (acc[Q] * j) / rows; while (k < Q - 1 && acc[k + 1] < d) k++; out.push(lerp(y0, y1, (k + clamp((d - acc[k]) / (acc[k + 1] - acc[k] || 1))) / Q)); }
  return out;
}

export type LegRow = { /** Distance down the leg. */ s: number; off?: number; ao?: number };
export type LegSpec = { rows: LegRow[]; /** Side and depth radius at distance s, slice angle t. */ r: (s: number, t: number) => [number, number]; gap: number; /** Distance over which the thigh rounds out below the crotch. */ blend: number; ao?: (s: number, t: number) => number; drop?: number };
/** Continues a torso ring into two legs with a proper crotch: outer half of the ring stays, inner halves share a seam. */
export function splitLegs(m: Mesh, F: Figure, ring: number[], N: number, spec: LegSpec) {
  const half = N / 2, seam: number[] = [];
  const P = (id: number): V3 => [m.pos[id * 3], m.pos[id * 3 + 1], m.pos[id * 3 + 2]];
  const front = P(ring[N / 4]), back = P(ring[(3 * N) / 4]);
  for (const side of [0, 1]) {
    const sg = side ? -1 : 1, L = F.legs[side], q: V3 = [0, 0, 0];
    const torsoIdx = (i: number) => { const k = i - N / 4; return (((side ? half - k : k) % N) + N) % N; };
    m.grid(N, spec.rows.length - 1, (i, j, o) => {
      const { s, off = 0, ao = 1 } = spec.rows[j], t = -Math.PI / 2 + (i / N) * TAU, z = Math.sin(t);
      // The front seam lands on the inside of the thigh, not the middle of the leg, so no ridge runs down from the crotch.
      const a = t <= Math.PI / 2 ? t * 1.62 : 1.62 * Math.PI / 2 + (t - Math.PI / 2) * 0.38;
      let d: V3;
      if (i % N <= half) d = P(ring[torsoIdx(i % N)]);
      else { const zz = (z + 1) / 2; d = [0, front[1] - (spec.drop ?? 0.012) * 4 * zz * (1 - zz), lerp(back[2], front[2], zz)]; }
      const [rx, rz] = spec.r(s, a);
      L.point(s, (rx + off) * Math.cos(a), (rz + off) * Math.sin(a), q);
      const w = smooth(0, spec.blend, s), x = Math.max(q[0], spec.gap * smooth(0, 0.02, s));
      o[0] = lerp(d[0] * sg, x, w) * sg; o[1] = lerp(d[1] - s, q[1], w); o[2] = lerp(d[2], q[2], w);
      o[3] = (a + Math.PI / 2) * 0.09; o[4] = d[1] - s; o[5] = ao * (spec.ao?.(s, a) ?? 1);
    }, {
      closed: true, flip: !side,
      pid: (i, j) => {
        if (j) return undefined;
        if (i <= half) return m.pid[ring[torsoIdx(i)]];
        if (!side) { seam[i] = m.pid.length; return undefined; }
        return m.pid[seam[i]];
      },
    });
  }
}

/** Arm or sleeve skin: starts on the armhole loop and eases into a round tube along the limb. */
export function tube(m: Mesh, F: Figure, L: Limb, side: number, n: number, rows: number, hole: Armhole, r: (s: number, phi: number, v: number) => [number, number, number], end: number, start: (phi: number, o: V3) => void, extra?: (s: number, phi: number, o: Vert) => void, vs?: number[], flat?: (j: number) => number) {
  const sg = side ? -1 : 1, q: V3 = [0, 0, 0], a: V3 = [0, 0, 0], R0 = F.armR.x(0), under = Math.max(0.02, F.joint[1] - hole.bottom);
  return m.grid(n, rows, (i, j, o) => {
    const v = vs ? vs[j] : (j / rows) ** 1.12, phi = (i / n) * TAU, down = (1 - Math.cos(phi)) / 2;
    const s = lerp(lerp(-0.35 * R0, under, down), end, v), d = v * (end - lerp(0, under, down));
    const off = flat?.(j) ?? 0, [rx, rf, rb] = r(s, phi, v), c = Math.cos(phi), z = Math.sin(phi);
    const cap = s < 0 ? Math.sqrt(Math.max(0, 1 - (s / rx) ** 2)) : 1;
    L.point(s, (rx * cap + off) * c, ((z > 0 ? rf : rb) * cap + off) * z, q);
    start(phi, a);
    const w = smooth(0, 0.075, d);
    o[0] = lerp(a[0], q[0] * sg, w); o[1] = lerp(a[1], q[1], w); o[2] = lerp(a[2], q[2], w);
    o[3] = phi * 0.055; o[4] = -s; extra?.(s, phi, o);
  }, { closed: true, flip: !side });
}
