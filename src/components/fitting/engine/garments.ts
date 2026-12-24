import { LETTER_SIZES, SIZE_CHART, slotOf, type BodyShape, type GarmentSpec, type Measurements, type WornItem } from "@/lib/garment";
import type { BufferGeometry } from "three";
import { arcRows, armholePoint, bodyArmhole, buildBody, findY, K, makeFigure, section, splitLegs, Table, torsoPoint, tube, type Armhole, type Figure, type LegRow, type Pose } from "./figure";
import { clamp, cross, curve, lerp, Mesh, norm, smax, smooth, sub, TAU, type V3, type Vert } from "./math";
import { bareFoot, buildShoes, SHOE, shoeLegClearance, shoeLift } from "./shoes";

export type Mat = "body" | "fabric" | "rib" | "leather" | "sole" | "button" | "metal";
export type Part = { id: string; productId: number; geo: BufferGeometry; mat: Mat; color: string; pattern: NonNullable<GarmentSpec["pattern"]>; shade?: number };
export type OutfitInput = { shape: BodyShape; body: Measurements; items: WornItem[]; pose?: Pose; detail?: number; /** Leaves out the legs and feet of the body. */ bust?: boolean };
export type Outfit = { parts: Part[]; lift: number; height: number; /** Half the width needed to show it all while turning. */ reach: number; figure: Figure };

type Fold = (t: number, y: number) => number;
/** A garment laid round the torso: its slices, its folds, and helpers to pin details to its surface. */
type Shell = { tab: Table; fold: Fold; foldMax: number | ((y: number) => number); hem: number; draped: number; top: (t: number) => number; side: number; gap: number };

const TH = 0.0028; // visible cloth thickness at hems
const S = section(), U = section();
const seedOf = (id: number) => ((id * 9301 + 49297) % 233280) / 233280 * TAU;
/** Quiet, irregular cloth surface: never repeats evenly, stays within 0..1. */
const crumple = (t: number, y: number, s: number) => 0.5 + 0.25 * Math.sin(3 * t + 19 * y + s + 1.7 * Math.sin(2 * t - 11 * y + s)) + 0.25 * Math.sin(5 * t - 31 * y + 2.1 * s + 1.4 * Math.sin(3 * t + 17 * y));
const pinch = (t: number, at: number, w: number) => { const d = Math.atan2(Math.sin(t - at), Math.cos(t - at)); return Math.exp(-(d * d) / (w * w)); };


export function buildOutfit(input: OutfitInput): Outfit {
  const { shape, body, detail = 1 } = input;
  const order = { shoes: 0, bottom: 1, top: 2, outer: 3 } as const;
  const items = [...input.items].sort((a, b) => order[slotOf(a.spec.type)] - order[slotOf(b.spec.type)]);
  const shoe = items.find((i) => i.spec.type === "shoes"), top = items.find((i) => slotOf(i.spec.type) === "top"), bottom = items.find((i) => slotOf(i.spec.type) === "bottom"), outer = items.find((i) => slotOf(i.spec.type) === "outer");
  const kind = shoe ? (shoe.spec.shoe ?? "sneaker") : undefined;
  const F = makeFigure(shape, body, { pose: input.pose });
  const { H } = F, w = shape === "women";
  const under = F.torso.copy(), parts: Part[] = [];
  const tucked = !!top && !!bottom && top.spec.type !== "dress" && (top.spec.type === "shirt" || (bottom.spec.type === "skirt" && (top.spec.type === "tee" || (bottom.spec.flare ?? 0) > 0.3)));
  let legExtra: (s: number) => number = (s) => shoeLegClearance(F, kind, s), armExtra: (s: number) => [number, number] = () => [0, 0];
  const armholes = { drop: 0 };

  const cutOf = (size: string) => {
    const base = SIZE_CHART[shape][size] ?? body, i = LETTER_SIZES.indexOf(size as (typeof LETTER_SIZES)[number]);
    return { C: SIZE_CHART[shape][size] ? makeFigure(shape, { ...base, heightCm: body.heightCm }) : F, step: i < 0 ? 0 : i - 2 };
  };
  const waistTop = F.waist + (w ? 0.012 : -0.012) * H;

  // ---- shared pieces -------------------------------------------------------------------------------------------
  const point = (sh: Shell, t: number, y: number, off: number, o: Vert | V3) => torsoPoint(sh.tab, F.bumps, H, t, y, off + sh.fold(t, y), sh.draped, o);
  /** Slice angle whose surface sits at sideways distance x, on the front of the shell. */
  const angleAt = (sh: Shell, x: number, y: number) => { sh.tab.at(y, S); return Math.acos(clamp((Math.abs(x) / S.a) ** (S.n / 2), 0, 1) * Math.sign(x || 1)); };
  const emit = (item: WornItem, m: Mesh, id: string, mat: Mat, color = item.colorHex, shade?: number) => { if (m.idx.length) parts.push({ id: `${item.productId}-${id}`, productId: item.productId, geo: m.build(), mat, color, pattern: item.spec.pattern ?? "solid", shade }); };
  /** Folds a run of rows round both ends so hems show a turned edge with a stitch line. */
  const hemmed = (ys: number[], bottomIn = 0.024, topIn = 0.016, stitch = 0.02): { y: number; off: number; ao: number }[] => {
    const y0 = ys[0], y1 = ys[ys.length - 1], mid = ys.slice(1, -1).filter((y) => y > y0 + stitch + 0.006);
    return [
      ...[1, 0.66, 0.33].map((k) => ({ y: y0 + bottomIn * k, off: -TH, ao: 0.55 })), { y: y0, off: -TH, ao: 0.7 }, { y: y0 - 0.0012, off: -TH / 2, ao: 0.9 }, { y: y0, off: 0, ao: 1 },
      ...(stitch ? [{ y: y0 + stitch - 0.0016, off: 0, ao: 1 }, { y: y0 + stitch, off: -0.0009, ao: 0.72 }, { y: y0 + stitch + 0.0016, off: 0, ao: 1 }] : []),
      ...mid.map((y) => ({ y, off: 0, ao: 1 })),
      { y: y1, off: 0, ao: 1 }, { y: y1 + 0.0012, off: -TH / 2, ao: 0.9 }, { y: y1, off: -TH, ao: 0.7 }, { y: y1 - topIn / 2, off: -TH, ao: 0.6 }, { y: y1 - topIn, off: -TH, ao: 0.55 },
    ];
  };
  /** A slab of cloth floating just off a surface: plackets, lapels, pockets, bands. */
  const patch = (m: Mesh, nu: number, nv: number, th: number, fn: (u: number, v: number, off: number, o: Vert) => void, flip = false, closed = false) => {
    const U0 = closed ? 0 : 1;
    m.grid(nu + 2 * U0, nv + 2, (i, j, o) => {
      const e = (!closed && (i === 0 || i === nu + 2)) || j === 0 || j === nv + 2;
      fn(clamp((i - U0) / nu), clamp((j - 1) / nv), e ? -th : 0, o); if (e) o[5] *= 0.6;
    }, { flip, closed });
  };
  const button = (m: Mesh, p: V3, n: V3, r = 0.0056) => {
    const a = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = cross(n, a), prof: [number, number][] = [[1, 0], [1, 0.0018], [0.82, 0.0028], [0.62, 0.0021], [0.02, 0.002]];
    m.grid(18, 4, (i, j, o) => { const t = (i / 18) * TAU, [k, h] = prof[j], c = Math.cos(t) * r * k, s = Math.sin(t) * r * k; for (let q = 0; q < 3; q++) o[q] = p[q] + a[q] * c + b[q] * s + n[q] * h; o[3] = c; o[4] = s; }, { closed: true, flip: true });
  };
  const normalAt = (sh: Shell, t: number, y: number, off: number): [V3, V3] => {
    const p: V3 = [0, 0, 0], a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; point(sh, t, y, off, p); point(sh, t + 0.02, y, off, a); point(sh, t, y + 0.004, off, b);
    return [p, norm(cross(sub(b, p), sub(a, p)))];
  };
  const claim = (sh: Shell) => {
    const max = sh.foldMax, last = Math.max(0, Math.floor(((sh.hem - 0.004) / under.top) * K));
    for (let i = K; i >= 0; i--) {
      // Under a hem the next layer eases back in rather than stepping, the way cloth hangs.
      const y = under.y(i), k = Math.max(i, last), e = (typeof max === "number" ? max : max(Math.max(y, sh.hem))) + 0.001 - Math.max(0, sh.hem - y) * 0.16;
      if (sh.hem - y > 0.3) break;
      under.a[i] = Math.max(under.a[i], sh.tab.a[k] + e); under.f[i] = Math.max(under.f[i], sh.tab.f[k] + e); under.b[i] = Math.max(under.b[i], sh.tab.b[k] + e);
    }
  };

  /** Slices for anything worn on the torso. Returns how far the cloth is stretched (0..1). */
  const shellTable = (C: Figure, o: { ease: number; follow: number; gap: number; pressTo?: number; flare?: number; hem: number; cinch?: boolean; hemPull?: number }) => {
    const tab = under.copy(); let strain = 0;
    const cs = C.torso.at(C.chest, section()), hs = C.torso.at(C.hip, section()), e = (o.ease / TAU) * 1.05, yW = F.waist, L = yW - o.hem;
    const extra = L * (0.02 + 0.34 * (o.flare ?? 0));
    for (let i = 0; i <= K; i++) {
      const y = tab.y(i); if (y < o.hem - 0.04 || y > F.torso.top) continue;
      C.torso.at(Math.max(y, C.crotch), S); under.at(y, U);
      let a: number, f: number, b: number;
      if (y >= F.chest) {
        const r = smooth(0.728 * H, 0.796 * H, y); F.torso.at(y, U);
        a = lerp(S.a + e, U.a + o.gap, r); f = lerp(S.f + e, U.f + o.gap, r); b = lerp(S.b + e, U.b + o.gap, r); under.at(y, U);
      } else if (o.cinch && y < yW) {
        const hp = y > C.hip ? S : hs, v = (yW - y) / L, x = extra * v ** 1.12, tight = 1 - smooth(yW, yW - 0.05 * H, y);
        const ee = lerp(e, e * 0.6 + 0.001, tight); a = hp.a + ee + x; f = hp.f + ee + x * 0.94; b = hp.b + ee + x * 0.94;
        tab.n[i] = lerp(U.n, 2.05, clamp(v * (0.4 + (o.flare ?? 0) * 2)));
        tab.cx[i] = under.cx[i] * v;
      } else {
        const g = o.follow, hang = lerp(1, 0.985, smooth(F.chest, F.hip, y)), x = o.flare ? extra * clamp((yW - y) / L) ** 1.3 : 0;
        a = lerp(cs.a * hang, S.a, g) + e + x; f = lerp(cs.f * hang, S.f, g) + e + x; b = lerp(cs.b * hang * lerp(1, 0.96, smooth(F.chest, F.waist, y)), S.b, g) + e + x;
        if (o.flare && y < F.crotch) { tab.cx[i] = under.cx[i]; }
      }
      if (y > F.crotch && y < F.armpit) strain = Math.max(strain, clamp((F.torso.a[i] + 0.002 - a) / 0.012));
      if (o.pressTo !== undefined) { const r = 1 - smooth(o.pressTo - 0.004, o.pressTo + 0.085 * H, y) ** 0.8; a = lerp(a, U.a + 0.002, r); f = lerp(f, U.f + 0.002, r); b = lerp(b, U.b + 0.002, r); }
      if (o.hemPull) { const r = 1 - smooth(o.hem + 0.03, o.hem + 0.09, y); a = lerp(a, U.a + o.gap, r * o.hemPull); f = lerp(f, U.f + o.gap, r * o.hemPull); b = lerp(b, U.b + o.gap, r * o.hemPull); }
      const gap = o.pressTo !== undefined && y < o.pressTo + 0.01 ? 0.0028 : o.gap;
      tab.a[i] = smax(a, U.a + gap); tab.f[i] = smax(f, U.f + gap); tab.b[i] = smax(b, U.b + gap);
    }
    return { tab, strain };
  };
  /** Fine drag lines where a garment is stretched across the body. */
  const strainFold = (k: number): Fold => (k <= 0 ? () => 0 : (t, y) => {
    let d = 0; for (const [at, amp] of [[F.chest, 1], [F.hip + 0.03, 0.9], [F.waist, 0.6]]) d += amp * Math.exp(-(((y - at) / 0.05) ** 2));
    return k * 0.0034 * d * (0.5 + 0.5 * Math.sin(y * 210 + 2.6 * Math.cos(t * 2) + 1.2 * Math.sin(t * 3)));
  });

  const sleeves = (item: WornItem, sh: Shell, C: Figure, o: { long: boolean; ease: number; gap: number; rib?: boolean; cuff?: boolean; hemFlare?: number; reach?: number; hole: Armhole }) => {
    const m = new Mesh(), trim = new Mesh(), seed = seedOf(item.productId), cutK = C.limb / F.limb;
    const end = o.long ? F.armLen * (o.reach ?? 1) : F.armLen * (o.reach ?? 0.37), n = Math.round(40 * detail), rows = Math.round((o.long ? 74 : 26) * detail), prev = armExtra;
    const e = o.ease;
    const radius = (s: number) => {
      const raw = Math.max(F.armR.x(s), F.armR.x(0.06)), wrist = F.armR.x(F.armLen) + e * 0.35 + 0.006;
      let r = F.armR.x(clamp(s, 0, F.armLen * 0.3)) * cutK + e;
      if (o.long) r = lerp(r, wrist * (o.cuff || o.rib ? 1.42 : 1.5), smooth(0, end, s) ** 0.8);
      else r += (o.hemFlare ?? 0.004) * smooth(0, end, s);
      void raw; return r;
    };
    const cuffLen = o.rib ? 0.055 : o.cuff ? 0.058 : 0, bodyEnd = end - cuffLen + (cuffLen ? 0.006 : 0);
    const cuffR = F.armR.x(F.armLen) + prev(F.armLen)[0] + (o.rib ? 0.0045 : 0.0065 + e * 0.12);
    const at = (s: number, phi: number): [number, number, number] => {
      const ex = prev(s)[0], need = F.armR.x(s) + ex + o.gap, r = smax(radius(s), need, 0.006), slack = r - need;
      const zf = F.armR.f(s) - F.armR.x(s), sag = slack * 0.55 * -Math.cos(phi); // loose cloth rests on the outer arm and hangs inward
      const elbow = o.long ? Math.exp(-(((s - F.arms[0].mid) / 0.055) ** 2)) : 0, end2 = o.long ? smooth(end - 0.13, end - 0.05, s) : 0, cap = Math.exp(-(((s - 0.075) / 0.03) ** 2));
      const amp = Math.min(0.0065, 0.0016 + slack * 0.45), ruck = 0.5 + 0.5 * Math.sin(s * 128 + 1.5 * Math.cos(phi + seed) + seed + 1.3 * Math.sin(s * 41));
      const d = amp * (elbow * ruck * (0.55 - 0.45 * Math.cos(phi)) + end2 * ruck * 0.85 + 0.28 * crumple(phi, s, seed)) + cap * amp * 0.5 * (0.5 - 0.5 * Math.cos(phi)) * (0.5 + 0.5 * Math.sin(s * 170 + phi));
      const into = cuffLen ? smooth(bodyEnd - 0.03, bodyEnd, s) : 0, q = lerp(r + sag * 0.45 + d, cuffR + 0.0035, into); return [Math.max(q, need), Math.max(q + zf, F.armR.f(s) + ex + o.gap), Math.max(q + zf * 0.6, F.armR.b(s) + ex + o.gap)];
    };
    const main = Array.from({ length: rows + 1 }, (_, j) => (j / rows) ** 1.12);
    const last = cuffLen ? [1, 1] : [1, 1.0025, 1, 1 - 0.007 / end, 1 - 0.014 / end, 1 - 0.021 / end], flats = cuffLen ? [0, -0.004] : [0, -TH / 2, -TH, -TH, -TH, -TH];
    const st = 0.018 / end, vs = cuffLen ? [...main, ...last.slice(1)] : [...main.filter((v) => v < 1 - st - 0.012), 1 - st - 0.004, 1 - st, 1 - st + 0.004, ...last];
    const flat = (j: number) => { const k = j - (vs.length - last.length); return k < 0 ? (!cuffLen && k === -2 ? -0.0009 : 0) : flats[k]; };
    for (const side of [0, 1]) {
      const sg = side ? -1 : 1;
      tube(m, F, F.arms[side], side, n, vs.length - 1, o.hole, (s, phi) => at(s, phi), bodyEnd, (phi, q) => armholePoint(sh.tab, F.bumps, H, o.hole, phi, -0.002, sh.draped, sg, q), (s, phi, v) => { v[5] = 1 - 0.18 * Math.exp(-(((s - 0.09) / 0.05) ** 2)) * (0.5 - 0.5 * Math.cos(phi)); }, vs, flat);
      if (cuffLen) {
        const L = F.arms[side], q: V3 = [0, 0, 0], s0 = end - cuffLen, r0 = cuffR, zr = F.armR.f(F.armLen) - F.armR.x(F.armLen);
        const prof: [number, number][] = [[-0.001, -0.003], [0, 0.0004], [0.06, 0.0022], [0.5, 0.0024], [0.95, 0.0022], [1, 0.0005], [1, -0.0022], [0.6, -0.0022]];
        trim.grid(n, prof.length - 1, (i, j, v) => { const [k, off] = prof[j], phi = (i / n) * TAU; L.point(s0 + k * cuffLen, (r0 + off) * Math.cos(phi), (r0 + off + zr) * Math.sin(phi), q); v[0] = q[0] * sg; v[1] = q[1]; v[2] = q[2]; v[3] = phi * 0.03; v[4] = -k * cuffLen; v[5] = j > 5 ? 0.6 : 1; }, { closed: true, flip: !side });
      }
    }
    emit(item, m, "sleeves", o.rib && item.spec.type === "knit" ? "fabric" : "fabric");
    emit(item, trim, "cuffs", o.rib ? "rib" : "fabric");
    armExtra = (s) => { const q = prev(s)[0], k = 1 - smooth(end - 0.01, end + 0.09, s); return [k ? Math.max(q, (at(Math.min(s, end), 0)[0] - F.armR.x(Math.min(s, end)) + 0.002) * k) : q, 0]; };
  };

  /** Ring of cloth that rises round the neck and folds over: shirt collars, coat collars. */
  const collar = (item: WornItem, sh: Shell, o: { from: number; stand: number; fall: number; tip: number; off: number; roll: number; /** Clearance from the neck at the fold. */ neck: number; /** Share of the length over which the ends lie down flat. */ taper?: number; /** Angle the collar points are cut away from the centre front. */ spread?: number }) => {
    const m = new Mesh(), B: V3 = [0, 0, 0], E: V3 = [0, 0, 0], a0 = Math.PI - o.from, a1 = TAU + o.from;
    patch(m, Math.round(56 * detail), 16, 0.0018, (u, v, off, q) => {
      const t = lerp(a0, a1, u), front = Math.max(0, Math.sin(t)), edge = Math.min(u, 1 - u), y0 = sh.top(t);
      point(sh, t, y0 - 0.002, 0.001 + off, B);
      const st = o.stand * lerp(1, 0.8, front) * (o.taper ? lerp(0.12, 1, smooth(0, o.taper, edge)) : 1), l = Math.hypot(B[0], B[2] + 0.004) || 1;
      const T: V3 = [0, 0, 0]; torsoPoint(F.torso, F.bumps, H, t, y0 + st, o.neck, 0, T); if (o.taper) { const k = smooth(0, o.taper, edge); for (let i = 0; i < 3; i++) T[i] = lerp(B[i] + (i === 1 ? st : 0), T[i], k); }
      const back = Math.max(0, -Math.sin(t)), drop = o.fall * (0.3 + 0.32 * back + 0.42 * front ** 1.4) + o.tip * Math.exp(-((edge / 0.08) ** 2));
      const away = (o.spread ?? 0) * Math.exp(-((edge / 0.09) ** 2)) * (u < 0.5 ? 1 : -1);
      point(sh, t + away, y0 - Math.max(0.008, drop), o.off + off, E);
      if (v < 0.34) { const k = v / 0.34; for (let i = 0; i < 3; i++) q[i] = lerp(B[i], T[i], k); }
      else {
        const k = (v - 0.34) / 0.66, r = o.roll, M: V3 = [T[0] + (B[0] / l) * r, T[1] + r * 0.3, T[2] + (B[2] / l) * r];
        for (let i = 0; i < 3; i++) q[i] = (1 - k) ** 2 * T[i] + 2 * k * (1 - k) * M[i] + k * k * E[i];
      }
      q[3] = t * 0.07; q[4] = v * 0.08; q[5] = v < 0.3 ? 0.72 : 1;
    }, true);
    emit(item, m, "collar", "fabric");
  };
  const neckBand = (item: WornItem, sh: Shell, width: number) => {
    const m = new Mesh(); patch(m, Math.round(96 * detail), 5, 0.004, (u, v, off, o) => { const t = u * TAU, y = sh.top(t); point(sh, t, y + (v * width - 0.003) * (0.5 + 0.5 * Math.abs(Math.sin(t))), 0.0018 + 0.0012 * Math.sin(v * Math.PI) + off, o); o[3] = t * 0.06; o[4] = v * width; }, false, true);
    emit(item, m, "neck", "rib");
  };

  // ---- tops, dresses and outerwear -----------------------------------------------------------------------------
  const wearTop = (item: WornItem) => {
    const { spec } = item, { type } = spec, seed = seedOf(item.productId), { C, step } = cutOf(item.size), ease = spec.easeCm / 100, long = clamp(spec.length);
    const isOuter = type === "jacket" || type === "coat", dress = type === "dress", knit = type === "knit";
    const hemU = { tee: [0.585, 0.497, 0.44], shirt: [0.575, 0.478, 0.43], knit: [0.58, 0.492, 0.44], jacket: [0.575, 0.472, 0.43], coat: [0.41, 0.28, 0.15], dress: [0.4, 0.268, 0.062] }[type as "tee"];
    const hem = tucked && !isOuter ? waistTop - 0.13 : curve([0, 0.5, 1], hemU)(long) * H - step * (dress || type === "coat" ? 0.007 : 0.011);
    let flare = dress ? clamp(spec.flare ?? 0.25) : type === "coat" ? clamp(spec.flare ?? 0.12) : 0;
    if (outer && !isOuter && dress) flare = Math.min(flare, outer.spec.type === "coat" ? 0.16 : 0.7);
    const gap = isOuter ? (type === "coat" ? 0.011 : 0.009) : knit ? 0.0065 : 0.0045;
    const follow = { tee: w ? 0.38 : 0.2, shirt: w ? 0.35 : 0.25, knit: w ? 0.35 : 0.2, jacket: w ? 0.6 : 0.42, coat: w ? 0.35 : 0.25, dress: 0.96 }[type as "tee"];
    const { tab, strain } = shellTable(C, { ease, follow, gap, flare, hem, cinch: dress, pressTo: tucked && !isOuter ? waistTop : undefined, hemPull: knit && !tucked ? 0.75 : 0 });

    // Folds: soft hang from the bust, deep cones in a skirt, drag lines when tight.
    const loose = clamp((ease * 100 + Math.max(0, C.torso.at(C.chest, S).a - F.torso.at(F.chest, U).a) * 380) / 16), yW = F.waist, L = yW - hem;
    const n = Math.round(6 + flare * 5), depth = dress ? L * (0.018 + 0.085 * flare) : type === "coat" ? 0.007 : 0;
    const hang = knit ? 0.0045 : isOuter ? 0.0035 : 0.004 + 0.007 * loose, pull = strainFold(strain), cloth = isOuter ? 0.0014 : knit ? 0.0022 : 0.0028;
    const pressed = tucked && !isOuter;
    const fold: Fold = (t, y) => {
      const quiet = 1 - smooth(0.77 * H, 0.81 * H, y); let d = pull(t, y) + cloth * crumple(t, y, seed) * lerp(0.35, 1, quiet);
      if (dress || type === "coat") {
        if (y < yW) { const v = (yW - y) / L, ph = n * t + 1.1 * Math.sin(2 * t + seed) + 0.7 * Math.sin(3 * t + seed * 2), c = 0.5 + 0.5 * Math.cos(ph); d += depth * v ** 1.25 * (c ** 0.85) * (0.72 + 0.28 * Math.sin(t * 2 + seed * 3)) + (dress ? 0.004 * flare * c * smooth(0, 0.12, v) : 0); }
        else if (dress) d += 0.0025 * Math.exp(-(((y - yW) / 0.03) ** 2)) * (0.5 + 0.5 * Math.sin(n * 2 * t));
      } else {
        const v = clamp((F.chest - y) / (F.chest - hem)), ph = 5 * t + 1.3 * Math.sin(2 * t + seed) + 9 * (y - hem) * Math.sin(t + seed);
        d += hang * v ** 1.3 * (0.5 + 0.5 * Math.cos(ph)) * quiet;
        if (pressed) { const b = smooth(waistTop - 0.002, waistTop + 0.014, y) * (1 - smooth(waistTop + 0.03, waistTop + 0.1, y)); d = d * smooth(waistTop - 0.002, waistTop + 0.05, y) + b * (0.004 + 0.007 * loose) * (0.62 + 0.38 * Math.cos(9 * t + seed + Math.sin(3 * t))); }
      }
      if (type === "tee" || type === "shirt" || dress) for (const at of [0.42, Math.PI - 0.42]) d += 0.0035 * loose * pinch(t, at, 0.16) * Math.exp(-(((y - 0.735 * H) / 0.05) ** 2)); // pull from the armhole
      return d;
    };
    const neck = spec.neckline ?? (type === "shirt" || isOuter ? "collar" : "crew");
    const nx = { crew: 0.0385, v: dress ? 0.052 : 0.043, collar: 0.0365, turtle: 0.036, strap: 0.05 }[neck] * H * (F.shoulder / ((w ? 0.0965 : 0.107) * H)) * (w ? 1 : 1.04);
    const side = findY(tab, nx, F.armpit, 0.86 * H);
    const df = { crew: 0.027, v: 0.082, collar: 0.021, turtle: 0.01, strap: 0.062 }[neck] * H, db = { crew: 0.007, v: 0.008, collar: 0.003, turtle: 0.002, strap: 0.04 }[neck] * H;
    const topAt = (t: number) => {
      const s = Math.sin(t), c = Math.abs(Math.cos(t));
      if (isOuter) return side - (s > 0 ? 0.02 * H * s ** 1.3 : 0.004 * H * -s);
      if (neck === "strap") return side;
      if (s > 0) return side - df * (neck === "v" ? (1 - c) ** 0.72 * 0.86 + 0.14 * s : s ** 1.5);
      return side - db * (-s) ** 1.5;
    };
    const sh: Shell = { tab, fold, foldMax: 0, hem, draped: isOuter ? 0.85 : knit ? 0.7 : 0.55, top: topAt, side, gap };
    sh.foldMax = pressed ? 0 : dress ? (y) => 0.004 + (y < yW ? depth * ((yW - y) / L) ** 1.25 : 0) : 0.004 + (type === "coat" ? 0.001 : hang * 0.7);

    // Shirt tails curve up at the sides.
    const tail = type === "shirt" && !tucked ? 0.032 * H : 0, hemAt = (t: number) => hem + tail * Math.cos(t) ** 2 * Math.abs(Math.cos(t)) - (dress ? depth * 0.12 * Math.cos(n * t + 1.1 * Math.sin(2 * t + seed) + 0.7 * Math.sin(3 * t + seed * 2)) : 0);
    const sleeve = spec.sleeve ?? (isOuter || knit || type === "shirt" ? "long" : dress ? "none" : "short");
    const base = bodyArmhole(F), hx = sleeve === "none" ? (neck === "strap" ? nx + 0.026 : F.shoulder * 0.8) : F.shoulder * 0.93;
    const hole: Armhole = { x: hx, bottom: base.bottom - (sleeve === "none" ? 0.004 : 0.006 + ease * 0.14 + Math.max(0, step) * 0.004), top: findY(tab, hx, F.armpit, 0.86 * H) };

    const m = new Mesh(), cols = Math.round((dress || type === "coat" ? 52 : 36) * detail) * 4;
    const ys = arcRows(tab, hem, side, Math.round((dress || type === "coat" ? 104 : 74) * detail)), rows = hemmed(ys, 0.03, 0.012, knit ? 0 : isOuter ? 0.028 : 0.02);
    const open = isOuter, gapAt = (y: number) => (type === "coat" ? curve([hem, 0.45 * H, 0.6 * H, 0.72 * H, 0.8 * H, side], [0.105, 0.075, 0.055, 0.052, 0.058, 0.05]) : curve([hem, 0.52 * H, 0.61 * H, 0.72 * H, 0.8 * H, side], [0.085, 0.06, 0.042, 0.05, 0.056, 0.05]))(y);
    const place = (t: number, r: { y: number; off: number; ao: number }, o: Vert, extra = 0) => {
      const y1 = topAt(t), y0 = hemAt(t), y = y0 + ((r.y - hem) * (y1 - y0)) / (side - hem);
      point(sh, t, y, r.off + extra, o); o[3] = t * 0.155; o[4] = y;
      o[5] = r.ao;
      if (dress && y < yW) { const c = 0.5 + 0.5 * Math.cos(n * t + 1.1 * Math.sin(2 * t + seed) + 0.7 * Math.sin(3 * t + seed * 2)); o[5] *= 1 - 0.34 * (1 - c) * smooth(0, 0.5, (yW - y) / L) * (0.25 + flare); }
      if (sleeve === "none") {
        const c = (y - hole.bottom) / (hole.top - hole.bottom), ax = Math.abs(o[0]);
        o[6] = c <= 0 ? 0.03 - c * 0.05 : c >= 1.02 ? 0.05 : lerp(tab.at(hole.bottom, S).a + 0.004, hole.x, smooth(0, 1, c) ** 0.6) - 0.014 * Math.sin(Math.PI * clamp(c)) - ax;
        if (neck === "strap" && r.off < 0 && r.y > side - 0.03) o[6] = -1;
        else if (neck === "strap") o[6] = Math.min(o[6], smax(ax - nx, side - (o[2] > -0.01 ? df : db) - y, 0.07));
      }
    };
    if (!open) m.grid(cols, rows.length - 1, (i, j, o) => place((i / cols) * TAU, rows[j], o), { closed: true, clip: sleeve === "none", edge: 0.003 });
    else {
      const cu = [{ u: 0.02, off: -TH }, { u: 0, off: -TH }, { u: 0, off: 0 }, ...Array.from({ length: cols }, (_, i) => ({ u: (i + 1) / cols, off: 0 })), { u: 1, off: -TH }, { u: 0.98, off: -TH }];
      m.grid(cu.length - 1, rows.length - 1, (i, j, o) => {
        const r = rows[j], y = Math.min(r.y, side), a = angleAt(sh, gapAt(y), y), t = lerp(Math.PI - a, TAU + a, cu[i].u), edge = Math.min(cu[i].u, 1 - cu[i].u);
        place(t, r, o, cu[i].off + 0.007 * (1 - smooth(0, 0.1, edge)) * smooth(F.chest, F.waist, y)); if (cu[i].off) o[5] *= 0.7;
      });
    }
    emit(item, m, "body", "fabric");
    if (sleeve !== "none") sleeves(item, sh, C, { long: sleeve === "long", ease: (isOuter ? 0.009 : knit ? 0.007 : 0.006) + ease * 0.055, gap: gap * 0.85, rib: knit, cuff: type === "shirt" && sleeve === "long", hole, hemFlare: dress ? 0.002 : 0.004 + ease * 0.05, reach: sleeve === "long" ? 1.0 + step * 0.012 + (isOuter ? 0.02 : 0) : 0.36 + step * 0.012 });

    const trim = new Mesh(), rib = new Mesh(), btn = new Mesh();
    if (!isOuter && (neck === "crew" || neck === "v") && !(dress && neck === "v")) neckBand(item, sh, knit ? 0.02 : dress ? 0.007 : 0.015);
    if (neck === "turtle") {
      const y1 = 0.888 * H, prof = ([[0, 0.002], [0.25, 0.004], [0.7, 0.0045], [0.96, 0.005], [1, 0.0075], [0.97, 0.0105], [0.75, 0.0125], [0.45, 0.013], [0.05, 0.0125], [0, 0.011], [-0.06, 0.006]] as [number, number][]).reverse();
      rib.grid(Math.round(80 * detail), prof.length - 1, (i, j, o) => { const t = (i / Math.round(80 * detail)) * TAU, [v, off] = prof[j], y0 = topAt(t) - 0.004, y = lerp(y0, y1, v); if (y < side) point(sh, t, y, off - 0.001, o); else { torsoPoint(F.torso, F.bumps, H, t, y, off + lerp(gap, 0.001, smooth(side, side + 0.02, y)), 0, o); } o[3] = t * 0.055; o[4] = y; }, { closed: true });
    }
    if (knit && !tucked) patch(rib, cols, 6, 0.004, (u, v, off, o) => { const t = u * TAU; point(sh, t, hem - 0.002 + v * 0.058, 0.0016 + off, o); o[3] = t * 0.155; o[4] = v * 0.058; }, false, true);
    if (type === "shirt" || (dress && neck === "collar")) {
      const yb = dress ? hem + 0.004 : hemAt(Math.PI / 2) + 0.001, yt = topAt(Math.PI / 2) - 0.002, off0 = 0.0022;
      patch(trim, 4, Math.round(60 * detail), 0.002, (u, v, off, o) => { const y = lerp(yb, yt, v), x = (u - 0.5) * 0.032; point(sh, angleAt(sh, -x, y), y, off0 + off, o); o[3] = x + 0.1; o[4] = y; });
      const pitch = dress ? 0.095 : 0.082; for (let y = yt - 0.012; y > yb + 0.05; y -= pitch) { if (tucked && y < waistTop + 0.01) break; button(btn, ...normalAt(sh, Math.PI / 2, y, off0 + 0.0008)); }
      collar(item, sh, { from: Math.PI / 2 - 0.1, spread: outer ? 0.06 : 0.32, stand: 0.021, fall: outer ? 0.034 : 0.046, tip: 0.036, off: outer ? 0.004 : 0.006, roll: 0.012, neck: 0.0075 });
      if (type === "shirt") { // chest pocket, wearer's left
        const px = 0.052 * H * 0.98 + 0.012, py = 0.728 * H, pw = 0.1;
        patch(trim, 10, 10, 0.0016, (u, v, off, o) => { const x = px + (u - 0.5) * pw * 0.94, y = py + (v - 0.55) * 0.11 - (v < 0.1 ? 0.012 * (1 - Math.abs(u - 0.5) * 2) : 0); point(sh, angleAt(sh, x, y), y, 0.0016 + off, o); o[3] = x; o[4] = y; }, true);
      }
    }
    if (isOuter) {
      const coat = type === "coat", yBreak = (coat ? 0.655 : 0.64) * H, lw = (coat ? 0.082 : 0.068) * (w ? 1 : 1.12), yPeak = (coat ? 0.788 : 0.782) * H;
      if (neck === "collar" || neck === "v") {
        for (const sg of [1, -1]) patch(trim, 9, Math.round(40 * detail), 0.0035, (u, v, off, o) => {
          const yTop = lerp(topAt(1.0) - 0.004, yPeak, u ** 0.9), y = lerp(yBreak, yTop, v), k = smooth(0, 1, v ** 0.9) * lerp(1, 0.96, v), x = gapAt(y) - 0.004 + u * lw * k;
          point(sh, angleAt(sh, x * sg, y), y, 0.0065 + 0.009 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * k * (1 - u * 0.4) + off, o); o[3] = x * sg; o[4] = y;
        }, sg > 0);
        if (neck === "collar") collar(item, sh, { from: 0.98, stand: coat ? 0.026 : 0.021, fall: coat ? 0.09 : 0.068, tip: 0.004, off: 0.0115, roll: 0.017, neck: 0.015, taper: 0.2 });
      } else neckBand(item, sh, 0.02);
      // flap pockets and buttons
      const py = (coat ? 0.55 : 0.535) * H;
      if (py > hem + 0.06) for (const sg of [1, -1]) patch(trim, 14, 6, 0.0028, (u, v, off, o) => { const y = py + v * 0.05, t0 = angleAt(sh, gapAt(py) + 0.045, py), t = t0 - u * 0.78; point(sh, sg > 0 ? t : Math.PI - t, y + u * 0.012, 0.0032 + off, o); o[3] = t * 0.155 * sg; o[4] = y; }, sg > 0);
      for (let k = 0; k < (coat ? 3 : 2); k++) { const y = yBreak - 0.012 - k * (coat ? 0.105 : 0.095); if (y > hem + 0.05) { const t = angleAt(sh, -(gapAt(y) + 0.02), y); button(btn, ...normalAt(sh, t, y, 0.006), coat ? 0.0125 : 0.0095); } }
    }
    if (dress) patch(trim, cols, 5, 0.002, (u, v, off, o) => { const t = u * TAU; point(sh, t, yW - 0.008 + v * 0.02, 0.0022 + off, o); o[3] = t * 0.155; o[4] = v * 0.02; }, false, true);
    emit(item, trim, "trim", "fabric"); emit(item, rib, "rib", "rib"); emit(item, btn, "buttons", "button");
    claim(sh); armholes.drop = Math.max(armholes.drop, step);
  };

  // ---- skirts --------------------------------------------------------------------------------------------------
  const wearSkirt = (item: WornItem) => {
    const { spec } = item, { C, step } = cutOf(item.size), seed = seedOf(item.productId), ease = spec.easeCm / 100, flare = outer ? Math.min(spec.flare ?? 0.3, outer.spec.type === "coat" ? 0.16 : 0.7) : clamp(spec.flare ?? 0.3);
    const yW = waistTop, hem = curve([0, 0.5, 1], [0.375, 0.262, 0.068])(clamp(spec.length)) * H - step * 0.007, L = yW - hem, tab = under.copy(), e = (ease / TAU) * 1.05;
    const ws = C.torso.at(C.waist, section()), hs = C.torso.at(C.hip, section()), extra = L * (0.012 + 0.4 * flare); let strain = 0;
    for (let i = 0; i <= K; i++) {
      const y = tab.y(i); if (y < hem - 0.04 || y > yW + 0.03) continue;
      C.torso.at(Math.max(y, C.hip), S); under.at(y, U);
      const v = clamp((yW - y) / L), h = y > C.hip ? S : hs, x = extra * v ** 0.98 - (flare < 0.12 ? 0.026 * smooth(0.3, 1, v) : 0), g = e * smooth(0, 0.2, v) + Math.max(0, ws.a - F.torso.at(F.waist, section()).a) * 0.2 * (1 - v);
      const a = Math.min(h.a, y > C.waist ? ws.a : 9) + g + x, f = Math.min(h.f, y > C.waist ? ws.f : 9) + g + x * 0.92, b = Math.min(h.b, y > C.waist ? ws.b : 9) + g + x * 0.92;
      if (y > F.crotch) strain = Math.max(strain, clamp((F.torso.at(y, S).a + 0.001 - a) / 0.012)); under.at(y, U);
      tab.a[i] = smax(a, U.a + 0.0045); tab.f[i] = smax(f, U.f + 0.0045); tab.b[i] = smax(b, U.b + 0.0045);
      tab.n[i] = lerp(U.n, 2.05, clamp(v * (0.35 + 2.4 * flare))); tab.cx[i] = under.cx[i] * v;
    }
    const n = Math.round(7 + flare * 5), depth = L * (0.008 + 0.1 * flare), pull = strainFold(strain);
    const phase = (t: number) => n * t + 1.2 * Math.sin(2 * t + seed) + 0.75 * Math.sin(3 * t + seed * 2);
    const fold: Fold = (t, y) => { const v = clamp((yW - y) / L), c = 0.5 + 0.5 * Math.cos(phase(t)); return pull(t, y) + 0.0016 * crumple(t, y, seed) * smooth(0, 0.15, v) + depth * v ** 1.2 * c ** 0.85 * (0.72 + 0.28 * Math.sin(2 * t + seed * 3)) + 0.007 * flare * c * smooth(0.02, 0.2, v); };
    const sh: Shell = { tab, fold, foldMax: (y) => 0.003 + depth * clamp((yW - y) / L) ** 1.2, hem, draped: 0.5, top: () => yW, side: yW, gap: 0.0045 };
    const m = new Mesh(), cols = Math.round(60 * detail) * 4, R = Math.round(76 * detail), rows = hemmed(Array.from({ length: R + 1 }, (_, j) => lerp(hem, yW, j / R)), 0.035, 0.01, 0.024);
    m.grid(cols, rows.length - 1, (i, j, o) => { const t = (i / cols) * TAU, r = rows[j], c = 0.5 + 0.5 * Math.cos(phase(t)), v = clamp((yW - r.y) / L), y = r.y - depth * 0.16 * (c - 0.5) * v; point(sh, t, y, r.off, o); o[3] = t * 0.155; o[4] = r.y; o[5] = r.ao * (1 - 0.42 * (1 - c) * smooth(0, 0.45, v) * (0.2 + flare)); }, { closed: true });
    emit(item, m, "body", "fabric");
    const band = new Mesh(); patch(band, cols, 6, 0.003, (u, v, off, o) => { const t = u * TAU; point(sh, t, yW - 0.03 + v * 0.032, 0.0024 + 0.0008 * Math.sin(v * Math.PI) + off, o); o[3] = t * 0.155; o[4] = v * 0.032; }, false, true);
    emit(item, band, "band", "fabric"); claim(sh);
    for (let i = 0; i <= K; i++) if (under.y(i) > yW - 0.034 && under.y(i) < yW + 0.004) { under.a[i] += 0.002; under.f[i] += 0.002; under.b[i] += 0.002; }
  };

  // ---- trousers and shorts -------------------------------------------------------------------------------------
  const wearTrousers = (item: WornItem) => {
    const { spec } = item, shorts = spec.type === "shorts", { C, step } = cutOf(item.size), seed = seedOf(item.productId), ease = spec.easeCm / 100, flare = clamp(spec.flare ?? 0.2), e = (ease / TAU) * 1.05;
    const yW = waistTop, tab = under.copy(), ws = C.torso.at(C.waist, section()); let strain = 0;
    for (let i = 0; i <= K; i++) {
      const y = tab.y(i); if (y < F.crotch - 0.06 || y > yW + 0.03) continue;
      C.torso.at(Math.max(y, C.crotch), S); under.at(Math.max(y, F.crotch), U);
      const v = smooth(yW, C.hip, y), g = e * lerp(0.3, 1, v), cap = y > C.waist;
      const a = (cap ? ws.a : S.a) + g, f = (cap ? ws.f : S.f) + g, b = (cap ? ws.b : S.b) + g;
      strain = Math.max(strain, clamp((F.torso.at(Math.max(y, F.crotch), S).a + 0.001 - a) / 0.012)); under.at(Math.max(y, F.crotch), U);
      tab.a[i] = smax(a, U.a + 0.0045); tab.f[i] = smax(f, U.f + 0.0045); tab.b[i] = smax(b, U.b + 0.0045); tab.n[i] = U.n; tab.cz[i] = U.cz; tab.cx[i] = 0;
    }
    const pull = strainFold(strain), denim = spec.pattern === "denim", crease = denim || spec.pattern === "knit" || shorts ? 0 : 0.0055;
    const fold: Fold = (t, y) => pull(t, y) + 0.0018 * crumple(t, y, seed) * smooth(yW, yW - 0.06, y) + 0.0035 * smooth(F.crotch + 0.09, F.crotch, y) * Math.abs(Math.sin(t)) ** 3 * (0.5 + 0.5 * Math.sin(y * 160 + 5 * Math.abs(Math.cos(t))));
    const sh: Shell = { tab, fold, foldMax: 0.0025, hem: F.crotch, draped: 0.5, top: () => yW, side: yW, gap: 0.0045 };
    const L = F.legLen, end = (shorts ? curve([0, 0.5, 1], [0.15, 0.31, 0.47]) : curve([0, 0.5, 1], [0.76, 1.0, 1.05]))(clamp(spec.length)) * L + step * 0.008;
    const kc = C.leg / F.leg, thigh = F.legR.x(0.1 * L) * kc + e * 0.7 + 0.001 + flare * 0.014, hemR = shorts ? thigh + 0.004 + flare * 0.03 : (w ? 0.047 : 0.055) + 0.08 * flare + e * 0.3 + step * 0.0015;
    const knee = lerp(thigh, hemR, 0.84), prof = shorts ? curve([0, 0.1 * L, end], [thigh * 1.04, thigh, hemR]) : curve([0, 0.1 * L, 0.46 * L, end], [thigh * 1.04, thigh, Math.min(knee, thigh * 0.97), hemR]);
    const extra = legExtra;
    const radii = (s: number, t: number): [number, number] => {
      const p = prof(s), rx = smax(p, F.legR.x(s) + extra(s) + 0.005), fb = Math.sin(t) > 0 ? F.legR.f(s) : F.legR.b(s), rz = smax(p * 1.1, fb + extra(s) + 0.005), slack = rx - F.legR.x(s);
      const br = shorts ? 0 : smooth(end - 0.17, end - 0.03, s) * (0.35 + clamp(spec.length)), kn = shorts ? 0 : Math.exp(-(((s - 0.47 * L) / 0.06) ** 2)), up = 1 - smooth(0.02, 0.14 * L, s);
      const ruck = 0.5 + 0.5 * Math.sin(s * 105 + 1.7 * Math.cos(t - 0.6) + seed + 1.1 * Math.sin(s * 37)), amp = Math.min(0.0062, 0.0015 + slack * 0.2);
      const d = amp * (br * ruck * (1 - flare * 0.7) + kn * ruck * (0.5 - 0.5 * Math.sin(t)) + 0.45 * crumple(t, s, seed)) + 0.0025 * up * ruck * Math.max(0, Math.sin(t)) + flare * 0.012 * smooth(0.45 * L, end, s) * (0.5 + 0.5 * Math.cos(4 * t + seed));
      const cr = crease * smooth(0.02, 0.16, s) * (Math.exp(-(((t - Math.PI / 2) / 0.16) ** 2)) + Math.exp(-(((t + Math.PI / 2) / 0.16) ** 2)) + Math.exp(-(((t - 1.5 * Math.PI) / 0.16) ** 2)));
      return [rx + d, rz + d + cr];
    };
    const m = new Mesh(), N = Math.round(30 * detail) * 4, y0 = F.crotch - 0.004 - ease * 0.08, R = Math.round(34 * detail);
    const up = [...Array.from({ length: R + 1 }, (_, j) => ({ y: lerp(y0, yW, j / R), off: 0, ao: 1 })), { y: yW + 0.001, off: -TH / 2, ao: 0.9 }, { y: yW, off: -TH, ao: 0.7 }, { y: yW - 0.02, off: -TH, ao: 0.5 }];
    const ring = m.grid(N, up.length - 1, (i, j, o) => { const t = (i / N) * TAU, r = up[j]; point(sh, t, r.y, r.off, o); o[3] = t * 0.155; o[4] = r.y; o[5] = r.ao; }, { closed: true });
    const st = shorts ? 0.026 : 0.022, Q = Math.round((shorts ? 30 : 84) * detail);
    const legRows: LegRow[] = [...Array.from({ length: Q + 1 }, (_, j) => ({ s: ((end - st - 0.004) * j) / Q })), { s: end - st, ao: 0.74, off: -0.0009 }, { s: end - st + 0.002 }, { s: end }, { s: end + 0.0012, off: -TH / 2, ao: 0.9 }, { s: end, off: -TH, ao: 0.7 }, ...[0.008, 0.016, 0.024, 0.032].map((k) => ({ s: end - k, off: -TH, ao: 0.55 }))];
    splitLegs(m, F, ring[0], N, { rows: legRows, r: radii, gap: 0.0085, blend: 0.15 * H, drop: 0.016 });
    emit(item, m, "body", "fabric");
    const trim = new Mesh(), btn = new Mesh();
    patch(trim, N, 6, 0.003, (u, v, off, o) => { const t = u * TAU; point(sh, t, yW - 0.036 + v * 0.038, 0.0024 + 0.0006 * Math.sin(v * Math.PI) + off, o); o[3] = t * 0.155; o[4] = v * 0.038; }, false, true);
    patch(trim, 3, 14, 0.0016, (u, v, off, o) => { const y = lerp(F.crotch + 0.035, yW - 0.034, v), x = u * 0.03 * smooth(0, 0.3, v); point(sh, angleAt(sh, x, y), y, 0.0014 + off, o); o[3] = x; o[4] = y; }, true); // fly
    for (const sg of [1, -1]) patch(trim, 3, 14, 0.0016, (u, v, off, o) => { const y = yW - 0.038 - v * 0.13, t = (denim ? 0.75 - 0.6 * smooth(0, 1, v) : 0.62 - 0.38 * v) + u * 0.05; point(sh, sg > 0 ? t : Math.PI - t, y, 0.0013 + off, o); o[3] = t * 0.15; o[4] = y; }, sg < 0); // hip pockets
    for (const a of [0.95, 0.12, -0.75, -Math.PI / 2]) for (const sg of a < -1.5 ? [1] : [1, -1]) patch(trim, 2, 6, 0.002, (u, v, off, o) => { const t = a + (u - 0.5) * 0.07; point(sh, sg > 0 ? t : Math.PI - t, yW - 0.041 + v * 0.046, 0.0055 * Math.sin(Math.PI * lerp(0.2, 0.8, v)) + 0.001 + off, o); o[3] = t * 0.15; o[4] = v * 0.05; }, sg < 0);
    if (denim) for (const sg of [1, -1]) patch(trim, 10, 10, 0.0016, (u, v, off, o) => { const y = F.hip - 0.055 + v * 0.13 - (v < 0.15 ? 0.016 * (1 - Math.abs(u - 0.5) * 2) : 0), t = -Math.PI / 2 + sg * (0.24 + u * 0.72); point(sh, t, y, 0.0016 + off, o); o[3] = t * 0.155; o[4] = y; }, sg < 0);
    button(btn, ...normalAt(sh, Math.PI / 2 - 0.06, yW - 0.017, 0.0032), 0.0085);
    emit(item, trim, "trim", "fabric"); emit(item, btn, "buttons", denim ? "metal" : "button");
    claim(sh);
    legExtra = (s) => (s < end ? Math.max(extra(s), radii(s, 0)[0] - F.legR.x(s)) : extra(s));
    // Skirts of coats and long tops must clear the trouser legs too.
    const o3: V3 = [0, 0, 0];
    for (let q = 0; q <= 160; q++) { const s = (q / 160) * end, a = radii(s, 0)[0]; F.legs[0].point(s, a, 0, o3); const i = Math.round((o3[1] / under.top) * K); for (const k of [i - 1, i, i + 1]) if (k >= 0 && k <= K) { under.a[k] = Math.max(under.a[k], Math.abs(o3[0]) + 0.004); const rz = radii(s, Math.PI / 2)[1]; under.f[k] = Math.max(under.f[k], o3[2] + rz - under.cz[k] + 0.003); under.b[k] = Math.max(under.b[k], under.cz[k] - o3[2] + rz + 0.003); } }
  };

  // ---- dress the form ------------------------------------------------------------------------------------------
  /** Let the arms hang just clear of the widest clothes. */
  const setArms = () => {
    if (input.pose) return;
    let need = 0.115; const t = under;
    for (let i = 0; i <= K; i++) { const y = t.y(i), d = F.joint[1] - y; if (d < 0.14 * H || d > 0.36 * H) continue; const s = d * 1.02, r = F.armR.x(Math.min(s, F.armLen)) + 0.02 + armExtraMax; need = Math.max(need, Math.asin(clamp((t.a[i] + r - F.joint[0]) / d, 0, 0.5))); }
    const f = makeFigure(shape, body, { armOut: Math.min(need, 0.32) }); F.arms = f.arms; F.pose = { ...F.pose, arms: f.pose.arms };
  };
  let armExtraMax = 0;
  const run = (measure: boolean) => {
    const queue = tucked ? [top, bottom, outer] : [bottom, top, outer];
    for (const it of queue) if (it) { const k = slotOf(it.spec.type); if (k === "bottom") (it.spec.type === "skirt" ? wearSkirt : wearTrousers)(it); else wearTop(it); if (measure) armExtraMax = Math.max(armExtraMax, armExtra(0.2)[0]); }
  };
  // Widths do not depend on the arms, so estimate once cheaply by table only when something bulky is worn.
  if (!input.pose) {
    const probe = under.copy(); let a = 0;
    for (const it of [top, outer]) if (it) {
      const { C } = cutOf(it.size), dress = it.spec.type === "dress", o = it === outer;
      const { tab } = shellTable(C, { ease: it.spec.easeCm / 100, follow: o ? 0.4 : dress ? 0.95 : 0.35, gap: 0.01, hem: 0.44 * H, flare: dress ? it.spec.flare ?? 0.25 : 0, cinch: dress });
      for (let i = 0; i <= K; i++) if (probe.y(i) < F.armpit) under.a[i] = Math.max(under.a[i], tab.a[i] + 0.004);
      a = Math.max(a, (o ? 0.012 : 0.007) + (it.spec.easeCm / 100) * 0.055 + Math.max(0, C.limb / F.limb - 1) * 0.045);
    }
    armExtraMax = a; setArms(); under.a.set(probe.a);
  }
  run(false);
  if (shoe && kind) for (const [i, p] of buildShoes(F, kind).entries()) {
    const color = p.tone === "white" ? "#efece6" : p.tone === "dark" && kind !== "sandal" ? "#2a2022" : shoe.colorHex;
    parts.push({ id: `${shoe.productId}-shoe${i}`, productId: shoe.productId, geo: p.mesh.build(), mat: p.mat, color, pattern: "solid" });
  }
  parts.unshift({ id: "body", productId: 0, geo: buildBody(F, bareFoot(F, kind ? SHOE[kind].pitch : 0, kind === "heel" ? 0.8 : 0, !!kind && kind !== "sandal"), detail, input.bust), mat: "body", color: "#ece5e1", pattern: "solid" });

  let reach = 0;
  for (const p of parts) { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 21) reach = Math.max(reach, Math.abs(a[i]), Math.abs(a[i + 2])); }
  return { parts, lift: shoeLift(kind), height: H, reach, figure: F };
}
