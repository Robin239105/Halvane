type Photo = { url: string; alt: string; color: string };

/** Photos of a piece in one colour, plus the ones that suit every colour. Falls back to all photos when that colour has none of its own. */
export function photosIn<T extends Photo>(images: T[], color?: string): T[] {
  const own = images.filter((i) => i.color === color);
  if (own.length) return images.filter((i) => i.color === color || !i.color);
  const shared = images.filter((i) => !i.color);
  if (shared.length) return shared;
  const first = images[0]?.color;
  return images.filter((i) => i.color === first);
}
/** False when shoppers would be looking at another colour. */
export const isShownIn = (images: Photo[], color?: string) => images.some((i) => i.color === color || !i.color);
