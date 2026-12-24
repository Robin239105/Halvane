import { cx } from "@/lib/format";

/** Advance widths of Jost 500 capitals, in em. They let a title be set to the exact width of its container without measuring in the browser. */
const EM: Record<string, number> = { A: 0.69, B: 0.601, C: 0.691, D: 0.701, E: 0.571, F: 0.521, G: 0.791, H: 0.744, I: 0.275, J: 0.276, K: 0.619, L: 0.481, M: 0.843, N: 0.783, O: 0.803, P: 0.578, Q: 0.82, R: 0.595, S: 0.579, T: 0.504, U: 0.656, V: 0.69, W: 1.02, X: 0.608, Y: 0.601, Z: 0.575, " ": 0.3, "'": 0.294, "’": 0.298, ",": 0.314, ".": 0.309, "-": 0.215, "&": 0.706, "?": 0.585, "!": 0.318, ":": 0.309 };
const width = (s: string) => [...s.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "")].reduce((n, ch) => n + (EM[ch] ?? (ch > "\u2E80" ? 1.05 : 0.65)), 0);
/** Past this a two-line title would be too small to read on a phone, so it wraps freely instead. */
const LONGEST = 13;

/** The most even split into two lines. */
function split(text: string): [string, string] | null {
  const words = text.split(" ");
  let best: [string, string] | null = null, w = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair: [string, string] = [words.slice(0, i).join(" "), words.slice(i).join(" ")], widest = Math.max(...pair.map(width));
    if (widest < w) { w = widest; best = pair; }
  }
  return best;
}

/**
 * Capitals cut to fill the line, like the wordmark. Long titles take two lines, sooner on narrow screens.
 * The parent must be a size container (`@container`). See .fit-title in globals.css.
 */
export function FitTitle({ as: Tag = "h2", id, children: text, cap = "19cqw", className }: { as?: "h1" | "h2" | "p" | "span"; id?: string; children: string; cap?: string; className?: string }) {
  const one = width(text), two = split(text);
  const narrow = two && one > 5.5, wide = two && one > 13;
  const w2 = two ? Math.max(...two.map(width)) : one;
  if (w2 > LONGEST) return <Tag id={id} className="title pt-8 break-words">{text}</Tag>;
  return (
    <Tag id={id} className={cx("fit-title", narrow && !wide && "fit-title-narrow", wide && "fit-title-two", /J/i.test(text) && "fit-title-j", /^J/i.test(text) && "fit-title-j-first", className)} style={{ "--w1": wide ? w2 : one, "--w2": w2, "--cap": cap } as React.CSSProperties}>
      {two && narrow ? <>{two[0]} <br className={wide ? undefined : "md:hidden"} />{two[1]}</> : text}
    </Tag>
  );
}
