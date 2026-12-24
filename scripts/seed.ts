/** Starter content. Each table is filled only while it is empty, so admin edits are never overwritten. */
import { db, schema } from "../src/db/index";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { CATALOG } from "./catalog";
import manifest from "./images.json";

const site = (n: string) => `/images/site/${n}.webp`;
const empty = (t: Parameters<ReturnType<typeof db.select>["from"]>[0]) => !db.select().from(t).limit(1).all().length;

const CATEGORIES = [
  ["dresses", "Dresses", "For Tuesdays, weddings and everything between. Shapes that move when you do.", "cat-dresses"],
  ["sets", "Matching sets", "Two pieces, one decision. Wear them together or split them up.", "cat-sets"],
  ["tops", "Tops", "Blouses and shirts for women, cut to be tucked in, left out or layered.", "cat-tops"],
  ["skirts", "Skirts", "Pleats, denim and long easy shapes. Made to be walked in.", "cat-skirts"],
  ["trousers", "Trousers and jeans", "Waists that stay up and legs that fall straight. Hemmed by our tailors if you need it.", "cat-trousers"],
  ["t-shirts", "T-shirts", "The ones you reach for first. Proper weight, collars that hold their shape.", "cat-tshirts"],
  ["shirts", "Shirts", "Men's shirts for work, weekends and that one dinner. Collars that sit flat.", "cat-shirts"],
  ["outerwear", "Jackets and knits", "The layer people see first. Coats, blazers and knits worth keeping on indoors.", "cat-outerwear"],
  ["shoes", "Shoes", "Sneakers, boots and heels to finish the outfit. Sizes EU 36 to 46.", "cat-shoes"],
] as const;

type S = typeof schema.services.$inferInsert;
const SERVICES: Omit<S, "sort">[] = [
  { slug: "alterations-fitting", name: "Alterations fitting", department: "tailoring", durationMin: 30, priceCents: 2000, image: site("svc-alterations"), summary: "Take in, let out, shorten, rescue.", description: "We pin the piece on you, agree the change and tell you the price and the day it will be ready. The fitting fee comes off the work.", includes: ["Pinning on you", "Written quote", "Fee taken off the final price"] },
  { slug: "hem-while-you-wait", name: "Hem while you wait", department: "tailoring", durationMin: 45, priceCents: 2800, image: site("svc-hemming"), summary: "Trousers and simple skirts, done before you leave.", description: "Wear the shoes you will wear with it. We mark, sew and press while you look around.", includes: ["Marking with your shoes on", "Machine or blind hem", "Press"] },
  { slug: "personal-styling", name: "Personal styling", department: "styling", durationMin: 90, priceCents: 9000, image: site("svc-styling"), summary: "Ninety minutes, one stylist, a full wardrobe pulled for you.", description: "Tell us what you need clothes for. We pull pieces before you arrive and work through it together in a private fitting room.", includes: ["Pieces prepared in your size", "Private fitting room", "Outfit list to take home"] },
];

const STAFF: (typeof schema.staff.$inferInsert)[] = [
  { name: "Ines", title: "Tailor", bio: "Hems, jackets and the occasional rescue.", departments: ["tailoring"] },
  { name: "Jonah", title: "Personal stylist", bio: "Finds the thing you would not have picked up.", departments: ["styling"] },
];

const POSTS = [
  { slug: "how-a-white-shirt-should-fit", title: "How a white shirt should fit", image: "jrn-white-shirt", excerpt: "Four places to check in the mirror, and the one people always miss.", body: `A white shirt has nowhere to hide. No pattern, no colour, just the cut. That makes it the best piece to learn fit on.

## Start at the shoulder
The seam should sit where your shoulder ends. If it slides down your arm the shirt is too big, and no tailor can fix that cheaply. Get the shoulder right and everything else can be adjusted.

## Then the chest
Button it and breathe in. The buttons should lie flat. If the fabric pulls into an X, go up a size.

## The collar
Close the top button, even if you never wear it that way. You should be able to slip two fingers in.

## The one people miss
Raise both arms. If the whole shirt comes untucked, the armholes are too low. A shirt that fits standing still but not reaching for a shelf does not fit.

Not sure between two sizes? Our online fitting room shows both on your measurements.` },
  { slug: "wash-denim-less", title: "Wash your jeans less", image: "jrn-denim-care", excerpt: "What to do between washes, and how to do it properly when the time comes.", body: `Denim gets better with wear and worse with washing. Heat and spinning fade the dye and tire the cotton.

## Between washes
- Hang them up inside out after wearing.
- Wipe small marks with a damp cloth.
- Air them by an open window overnight.

## When they need it
Turn them inside out. Wash cold, on a short cycle, with other dark things. Skip the softener, which breaks down stretch. Hang them by the waistband to dry, never in a hot dryer.

## The first wash
Dark indigo will bleed. Do it alone, and keep new jeans away from pale sofas for the first few wears.` },
  { slug: "why-your-size-changes", title: "Why your size changes from shop to shop", image: "jrn-size", excerpt: "The letter on the label is a suggestion. These three numbers are not.", body: `There is no world standard for a medium. Each brand picks a body, calls it M and works up and down from there. That is why you can be a small in one shop and a large next door on the same afternoon.

## Know three numbers
Chest, waist and hip, in centimetres. Measure over thin clothes, tape level, not tight. Write them on your phone. They are more useful than any letter.

## Then think about ease
Ease is the space between you and the cloth. A fitted dress may have 4 cm. A relaxed shirt may have 16. Two pieces in your size can feel completely different because of it.

## Put it to work
Enter your numbers in our fitting room. It suggests a size for each piece and shows where it sits close and where it hangs loose.` },
  { slug: "ten-pieces-many-outfits", title: "Ten pieces, a month of outfits", image: "jrn-capsule", excerpt: "A small wardrobe that works hard. Here is how we would build one.", body: `You do not need much. You need things that get on with each other.

## The list
- Two T-shirts, one white and one dark
- Two shirts, one crisp and one soft
- One knit
- One jacket that goes over all of it
- Jeans and one smarter pair of trousers
- One dress or skirt, or a third pair of trousers
- One pair of shoes you can walk in all day

## Pick a base colour
Choose navy, black or brown and stay with it for trousers, jacket and shoes. Let the tops do the talking.

## Test it before you buy it
Put the jacket on, then swap what is underneath. If a piece works with only one outfit, leave it behind.` },
  { slug: "make-shoes-last", title: "How to make good shoes last", image: "jrn-shoes", excerpt: "Five minutes a week, and a rule about rest days.", body: `Shoes wear out from the inside first. Your feet put moisture in, and leather needs a day to let it out.

## Give them a day off
Never wear the same pair two days running. Two pairs in rotation last much longer than two pairs worn one after the other.

## Trees or newspaper
Cedar shoe trees hold the shape and dry the lining. Crumpled newspaper is a decent stand-in for wet boots. Keep them off the radiator, which cracks leather.

## Five minutes a week
Brush off dirt, wipe with a damp cloth, and once a month work in a little cream. Get heels replaced before you wear through to the sole. It costs a fraction of new shoes.` },
];

export function seed() {
  const missing = [...CATALOG.filter((c) => !manifest.products.some((m) => m.slug === c.slug)).map((c) => c.slug)];
  if (missing.length) throw new Error(`Catalogue pieces without photos: ${missing.join(", ")}`);
  db.transaction((tx) => {
    if (empty(schema.settings)) tx.insert(schema.settings).values({ id: 1, data: { ...DEFAULT_SETTINGS, instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/", pinterest: "https://www.pinterest.com/" } }).run();
    if (empty(schema.categories)) CATEGORIES.forEach(([slug, name, description, img], sort) => tx.insert(schema.categories).values({ slug, name, description, image: site(img), sort }).run());
    if (empty(schema.services)) SERVICES.forEach((s, sort) => tx.insert(schema.services).values({ ...s, sort }).run());
    if (empty(schema.staff)) tx.insert(schema.staff).values(STAFF).run();
    if (empty(schema.posts)) POSTS.forEach((p, i) => tx.insert(schema.posts).values({ ...p, image: site(p.image), status: "published", publishedAt: new Date(Date.now() - i * 9 * 864e5) }).run());
    if (empty(schema.coupons)) tx.insert(schema.coupons).values({ code: "WELCOME10", type: "percent", value: 10, minSubtotalCents: 5000 }).run();
    if (empty(schema.products)) {
      const cats = tx.select().from(schema.categories).all();
      // Inserted last to first: the shop lists newest first, so it opens in catalogue order.
      CATALOG.map((c, n) => [c, n] as const).reverse().forEach(([c, n]) => {
        const { slug, category, colors, sizes, stock, ...rest } = c;
        const m = manifest.products.find((p) => p.slug === slug)!;
        const product = tx.insert(schema.products).values({ ...rest, slug, categoryId: cats.find((x) => x.slug === category)!.id, status: "active" }).returning().get();
        m.images.forEach((im, sort) => tx.insert(schema.productImages).values({ productId: product.id, url: im.file, alt: im.alt, color: "color" in im ? String(im.color) : "", sort }).run());
        colors.forEach(([color, colorHex], ci) => sizes.forEach((size, si) => tx.insert(schema.variants).values({
          productId: product.id, size, color, colorHex, sku: `HV${String(n + 1).padStart(3, "0")}-${ci + 1}-${size}`, stock: stock?.[si] ?? 8,
        }).run()));
      });
    }
  });
}
