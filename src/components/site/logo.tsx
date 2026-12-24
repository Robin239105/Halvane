import { cx } from "@/lib/format";

/** Drawn for the brand: every letter is straight strokes, with sharp A and V cut to the same angle. */
const H = "M0 0H16V42H62V0H78V100H62V57H16V100H0Z";
const A = "M0 100L36 0H54L90 100H72.5L64.600 78H25.400L17.500 100ZM30.500 64H59.500L45 23.600Z";
const LETTERS: [number, string][] = [
  [0, H], [88, A], [190, "M0 0H16V85H52V100H0Z"], [230, "M0 0H17.500L45 76.400L72.500 0H90L54 100H36Z"], [298, A],
  [402, "M0 0H17L66 73V0H82V100H65L16 27V100H0Z"], [504, "M0 0H56V15H16V42H52V57H16V85H56V100H0Z"],
];
export function Logo({ className, name = "Halvane" }: { className?: string; name?: string }) {
  return <svg viewBox="0 0 560 100" role="img" aria-label={name} fill="currentColor" fillRule="evenodd" className={cx("block w-full", className)}>{LETTERS.map(([x, d], i) => <path key={x} style={{ "--i": i } as React.CSSProperties} d={d} transform={`translate(${x})`} />)}</svg>;
}

const paths = {
  Instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></>,
  TikTok: <path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8M14 3.5c.3 2.8 2 4.6 5 4.9" />,
  Pinterest: <><circle cx="12" cy="12" r="8.7" /><path d="M10 19.5l2.2-9M9.2 12.8c-1.4-3 .6-5.300 3-5.300 2.300 0 3.700 1.500 3.500 3.700-.2 2.300-1.600 3.900-3.300 3.900-.9 0-1.500-.5-1.700-1.100" /></>,
};
export function SocialLinks({ links, className }: { links: { instagram: string; tiktok: string; pinterest: string }; className?: string }) {
  const all = [["Instagram", links.instagram], ["TikTok", links.tiktok], ["Pinterest", links.pinterest]] as const;
  return (
    <ul className={cx("flex gap-2", className)}>
      {all.filter(([, url]) => /^https:\/\//.test(url)).map(([name, url]) => (
        <li key={name}>
          <a href={url} target="_blank" rel="noopener" aria-label={`Halvane on ${name}`} className="grid size-11 place-items-center rounded-full border border-current/35 transition-colors hover:bg-white hover:text-ink">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[name]}</svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
