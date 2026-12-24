import { CanvasTexture, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, RGBAFormat, SRGBColorSpace, Vector2, type Material, type Texture } from "three";
import type { Part } from "./garments";

type Pattern = Part["pattern"];
const once = <T,>(cache: Map<string, T>, key: string, make: () => T) => { let v = cache.get(key); if (!v) cache.set(key, (v = make())); return v; };
const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const wrap = <T extends Texture>(t: T, metres: number) => { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(1 / metres); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; return t; };

// ---- cloth relief ------------------------------------------------------------------------------------------------
const reliefs = new Map<string, Texture>();
/** Bakes a tiling height function into a normal map. Coordinates run 0..1 across `metres` of cloth. */
function relief(key: string, metres: number, k: number, h: (x: number, y: number) => number) {
  return once(reliefs, key, () => {
    const N = 256, d = new Uint8Array(N * N * 4), H = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = h(x / N, y / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)]) * k, dy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    return wrap(new DataTexture(d, N, N, RGBAFormat), metres);
  });
}
const T = Math.PI * 2, tri = (x: number) => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);
const weave = () => relief("weave", 0.02, 1.6, (x, y) => { const u = x * 16, v = y * 16, over = (Math.floor(u) + Math.floor(v)) % 2; return over ? Math.sin((u % 1) * Math.PI) : Math.sin((v % 1) * Math.PI); });
const twill = () => relief("twill", 0.03, 2.6, (x, y) => tri((x + y) * 10) * 0.8 + 0.25 * Math.sin(x * T * 32));
const knitted = () => relief("knit", 0.11, 5, (x, y) => { const u = x * 10, c = tri(u); return Math.sqrt(c) * 0.9 + 0.55 * Math.sin((y * 14 + Math.abs((u % 1) - 0.5) * 1.3) * T); });
const ribbed = () => relief("rib", 0.04, 4, (x, y) => Math.sqrt(tri(x * 10)) + 0.12 * Math.sin(y * T * 24));
const grain = () => relief("grain", 0.05, 1.3, (x, y) => 0.5 * Math.sin(x * T * 9 + 3 * Math.sin(y * T * 5)) + 0.5 * Math.sin(y * T * 11 + 2.5 * Math.sin(x * T * 7)));

// ---- printed and woven colour --------------------------------------------------------------------------------------
const prints = new Map<string, Texture>();
const css = (c: Color) => `#${c.getHexString()}`;
const lum = (c: Color) => { const o = { h: 0, s: 0, l: 0 }; c.getHSL(o, SRGBColorSpace); return o.l; };
const shift = (c: Color, l: number, s = 0, h = 0) => c.clone().offsetHSL(h, s, l);
function print(hex: string, pattern: Pattern) {
  return once(prints, `${pattern}${hex}`, () => {
    const N = 512, c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d")!, base = new Color(hex), L = lum(base), light = L > 0.66, ivory = new Color("#f3eee4"), ink = new Color("#252a3f"), R = rand(7);
    let metres = 0.1;
    const fill = (x: Color) => { g.fillStyle = css(x); g.fillRect(0, 0, N, N); };
    if (pattern === "stripe") {
      metres = 0.066; fill(light ? base : ivory); g.fillStyle = css(light ? ink : base);
      for (let i = 0; i < 3; i++) g.fillRect(0, (i * N) / 3, N, N / 3 * 0.42);
    } else if (pattern === "check") {
      metres = 0.13; fill(base); const dark = css(shift(base, light ? -0.32 : L < 0.25 ? 0.16 : -0.15)), line = css(light ? shift(base, -0.45, 0.1) : shift(base, 0.35));
      g.globalAlpha = 0.5; g.fillStyle = dark; g.fillRect(0, 0, N * 0.42, N); g.fillRect(0, 0, N, N * 0.42);
      g.globalAlpha = 0.75; g.fillStyle = line; for (const p of [0.69, 0.75]) { g.fillRect(N * p, 0, 7, N); g.fillRect(0, N * p, N, 7); }
      g.globalAlpha = 1;
    } else if (pattern === "denim") {
      metres = 0.16; fill(base); const hi = css(shift(base, 0.2, -0.1)), lo = css(shift(base, -0.1));
      for (let i = 0; i < 15000; i++) { g.globalAlpha = 0.1 + R() * 0.24; g.fillStyle = R() > 0.5 ? hi : lo; const v = R() > 0.35; g.fillRect(R() * N, R() * N, v ? 1.5 : 4 + R() * 8, v ? 4 + R() * 16 : 1.5); }
      g.globalAlpha = 1;
    } else if (pattern === "floral") {
      metres = 0.2; fill(base); const petal = light ? ["#8f2f4d", "#c4657b", "#5a6b8c"] : ["#f3ddd3", "#e6a9a4", "#f2d7a0"], leaf = light ? "#5f7355" : "#a8b98f";
      const spots: [number, number, number][] = [[90, 100, 44], [330, 70, 34], [220, 240, 50], [440, 250, 38], [70, 360, 36], [330, 420, 46], [180, 470, 26], [470, 440, 24]];
      for (const [i, [x, y, r]] of spots.entries()) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        const turn = i * 1.3; g.save(); g.translate(x + ox, y + oy); g.rotate(turn);
        g.strokeStyle = leaf; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r, r * 1.2, r * 0.6, r * 2); g.stroke();
        g.fillStyle = leaf; for (const s of [1, -1]) { g.beginPath(); g.ellipse(r * 0.75 + s * 11, r * 1.45, 15, 7, s * 0.7, 0, T); g.fill(); }
        g.fillStyle = petal[i % 3]; for (let k = 0; k < 5; k++) { g.save(); g.rotate((k / 5) * T); g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.33, r * 0.48, 0, 0, T); g.fill(); g.restore(); }
        g.fillStyle = petal[(i + 1) % 3]; g.beginPath(); g.arc(0, 0, r * 0.22, 0, T); g.fill(); g.restore();
      }
    } else if (pattern === "knit") {
      metres = 0.12; fill(base); for (let i = 0; i < 5000; i++) { g.globalAlpha = 0.05 + R() * 0.12; g.fillStyle = R() > 0.5 ? "#fff" : css(shift(base, -0.2)); g.fillRect(R() * N, R() * N, 2 + R() * 7, 2); }
      g.globalAlpha = 1;
    }
    const t = wrap(new CanvasTexture(c), metres); t.colorSpace = SRGBColorSpace; return t;
  });
}

// ---- materials -------------------------------------------------------------------------------------------------------
const materials = new Map<string, Material>();
/** Inside of the cloth reads darker, which is what gives open necks, sleeves and hems their depth. */
const darkInside = <M extends MeshStandardMaterial>(m: M) => {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.42;"); };
  m.customProgramCacheKey = () => "dark-inside"; return m;
};
export function materialFor(p: Pick<Part, "mat" | "color" | "pattern">): Material {
  return once(materials, `${p.mat}${p.color}${p.pattern}`, () => {
    const color = new Color(p.color), L = lum(color), fuzz = shift(color, 0.2, -0.25);
    switch (p.mat) {
      case "body": return new MeshPhysicalMaterial({ color, roughness: 0.58, sheen: 0.3, sheenRoughness: 0.7, sheenColor: new Color("#fff4ee") });
      case "leather": return darkInside(new MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.15, clearcoatRoughness: 0.5, normalMap: grain(), normalScale: new Vector2(0.18, 0.18), side: DoubleSide }));
      case "sole": return new MeshStandardMaterial({ color, roughness: 0.75, side: DoubleSide });
      case "button": return new MeshPhysicalMaterial({ color: L > 0.5 ? shift(color, -0.24, -0.05) : shift(color, L < 0.2 ? 0.14 : -0.1), roughness: 0.35, clearcoat: 0.6, side: DoubleSide });
      case "metal": return new MeshStandardMaterial({ color: "#b98d5c", roughness: 0.35, metalness: 0.9, side: DoubleSide });
    }
    const rib = p.mat === "rib", printed = p.pattern !== "solid" && !(rib && p.pattern !== "knit");
    const ribColor = rib && p.pattern === "stripe" && L <= 0.66 ? new Color("#f3eee4") : color;
    const normalMap = rib ? ribbed() : p.pattern === "knit" ? knitted() : p.pattern === "denim" ? twill() : weave();
    const n = rib ? 0.6 : p.pattern === "knit" ? 0.6 : p.pattern === "denim" ? 0.6 : 0.2;
    return darkInside(new MeshPhysicalMaterial({
      color: printed ? "#ffffff" : ribColor, map: printed ? print(p.color, p.pattern) : null, normalMap, normalScale: new Vector2(n, n), roughness: 0.9,
      sheen: p.pattern === "knit" || rib ? 0.7 : 0.4, sheenRoughness: 0.55, sheenColor: fuzz, vertexColors: true, side: DoubleSide,
    }));
  });
}
