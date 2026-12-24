import { BufferAttribute, BufferGeometry } from "three";

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth maximum: never below either input, rounds the join over `k`. */
export const smax = (a: number, b: number, k = 0.008) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Monotone cubic interpolation: passes through every key without overshoot, so profiles never go lumpy. */
export function curve(xs: number[], ys: number[]) {
  const n = xs.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** x, y, z, u, v (metres of cloth), ao (1 = lit, 0 = dark), keep (cut away where negative). */
export type Vert = [number, number, number, number, number, number, number];
export const vert = (): Vert => [0, 0, 0, 0, 0, 1, 1];

/** Indexed mesh builder. `pid` ties vertices that share a position but not a uv, so shading stays seamless. */
export class Mesh {
  pos: number[] = []; uv: number[] = []; ao: number[] = []; pid: number[] = []; idx: number[] = [];
  private pids = 0;
  add(o: Vert, pid?: number) {
    this.pos.push(o[0], o[1], o[2]); this.uv.push(o[3], o[4]); this.ao.push(o[5]);
    this.pid.push(pid ?? this.pids++);
    return this.pid.length - 1;
  }
  /** Rows run along v, columns along u. Returns vertex ids [row][col]. */
  grid(cols: number, rows: number, fn: (i: number, j: number, o: Vert) => void, opt: { closed?: boolean; flip?: boolean; pid?: (i: number, j: number) => number | undefined; clip?: boolean; edge?: number } = {}) {
    const ids: number[][] = [], keep: number[] = [];
    const o = vert(), base = this.pid.length;
    for (let j = 0; j <= rows; j++) {
      const row: number[] = [];
      for (let i = 0; i <= cols; i++) {
        o[5] = 1; o[6] = 1;
        fn(i, j, o);
        const id = this.add(o, opt.closed && i === cols ? this.pid[row[0]] : opt.pid?.(i, j));
        keep[id - base] = o[6]; row.push(id);
      }
      ids.push(row);
    }
    const cuts = new Map<string, number>(), rim: [number, number][] = [];
    const K = (id: number) => keep[id - base] ?? 0;
    const cut = (a: number, b: number) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      let id = cuts.get(key);
      if (id === undefined) {
        const t = K(a) / (K(a) - K(b)), v = vert();
        for (let q = 0; q < 3; q++) v[q] = lerp(this.pos[a * 3 + q], this.pos[b * 3 + q], t);
        v[3] = lerp(this.uv[a * 2], this.uv[b * 2], t); v[4] = lerp(this.uv[a * 2 + 1], this.uv[b * 2 + 1], t); v[5] = lerp(this.ao[a], this.ao[b], t);
        id = this.add(v); cuts.set(key, id);
      }
      return id;
    };
    const tri = (a: number, b: number, c: number) => {
      if (opt.flip) [b, c] = [c, b];
      if (opt.clip) {
        const s = [a, b, c], k = s.map(K);
        const inside = k.filter((x) => x >= 0).length;
        if (!inside) return;
        if (inside < 3) {
          const poly: number[] = [], rimv: number[] = [];
          for (let q = 0; q < 3; q++) {
            const p = s[q], r = s[(q + 1) % 3];
            if (K(p) >= 0) poly.push(p);
            if (K(p) >= 0 !== K(r) >= 0) { const id = cut(p, r); poly.push(id); rimv.push(id); }
          }
          for (let q = 1; q < poly.length - 1; q++) this.idx.push(poly[0], poly[q], poly[q + 1]);
          if (rimv.length === 2) rim.push(K(s.find((p, q) => K(p) >= 0 && K(s[(q + 1) % 3]) < 0)!) >= 0 ? [rimv[0], rimv[1]] : [rimv[1], rimv[0]]);
          return;
        }
      }
      this.idx.push(a, b, c);
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = ids[j][i], b = ids[j][i + 1], c = ids[j + 1][i], d = ids[j + 1][i + 1];
      if ((i + j) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); }
    }
    // Turn cut edges inward so a neckline or armhole shows a real cloth thickness.
    if (rim.length && opt.edge) {
      const n = this.normals(), inner = new Map<number, number>();
      const into = (id: number) => {
        let q = inner.get(id);
        if (q === undefined) {
          const p = this.pid[id] * 3, v = vert();
          for (let k = 0; k < 3; k++) v[k] = this.pos[id * 3 + k] - n[p + k] * opt.edge!;
          v[3] = this.uv[id * 2]; v[4] = this.uv[id * 2 + 1]; v[5] = 0.6;
          q = this.add(v); inner.set(id, q);
        }
        return q;
      };
      for (const [a, b] of rim) { const c = into(a), d = into(b); this.idx.push(a, c, b, b, c, d); }
    }
    return ids;
  }
  private normals() {
    const n = new Float32Array(this.pids * 3), { pos: p, idx, pid } = this;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let q = 0; q < 3; q++) { const k = pid[idx[i + q]] * 3; n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
    }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    return n;
  }
  build() {
    const g = new BufferGeometry(), n = this.normals(), N = this.pid.length;
    const nor = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const k = this.pid[i] * 3;
      nor[i * 3] = n[k]; nor[i * 3 + 1] = n[k + 1]; nor[i * 3 + 2] = n[k + 2];
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = this.ao[i];
    }
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new BufferAttribute(nor, 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute("color", new BufferAttribute(col, 3));
    g.setIndex(N > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1));
    return g;
  }
}
