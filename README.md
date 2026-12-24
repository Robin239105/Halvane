# Halvane

An online store for a clothing brand, with the software to run it. Customers shop, try sizes on in an online fitting room and book tailoring or personal styling. The team works from its own admin panel.

![Halvane home page](screenshots/home-hero.webp)

## The shop

- Home page with campaign films and movement tied to the scroll, complete and still for visitors who ask for less motion
- Mega menu built from the live products, looks, services and posts
- Products with real photos for every colour, sizes, stock, saved pieces and reviews
- Bag, coupons and checkout, for delivery or collection in store
- Online fitting room: dress a 3D figure with your own measurements, or your own photo
- Bookings for tailoring and styling, with live free times
- Lookbook, journal, size guide and order tracking
- Legal pages, cookie choices, sitemap, structured data and social cards

## The admin

![Admin dashboard](screenshots/admin-dashboard.webp)

- **Today:** the day's bookings, one to-do list, low stock, sales and best sellers
- **Orders:** a board with drag and drop, side panels and packing slips
- **Bookings:** day, week and list views
- **Products and stock:** photos by colour, sizes and quick stock counts
- **Customers, messages, reviews, coupons, journal and shop settings**
- **Two kinds of login:** staff do the daily work, admins also see sales and settings
- Search with Cmd K or Ctrl K, keyboard shortcuts, dark mode and a phone layout

![Order board](screenshots/admin-orders.webp)

<details>
<summary>The full home page</summary>

![Full home page](screenshots/home-full-page.webp)

</details>

## Tech stack

| Part | Used |
| --- | --- |
| Framework | Next.js 16 (App Router, server actions), React 19 |
| Language | TypeScript 7 |
| Styling | Tailwind CSS 4, CSS scroll timelines |
| 3D fitting room | Three.js, React Three Fiber, Drei |
| Photo try-on | MediaPipe Tasks Vision, running in the browser |
| Database | SQLite with better-sqlite3 and Drizzle ORM |
| Validation | Zod |
| Bag and saved pieces | Zustand |
| Icons and type | Lucide, Jost |

## Run it

Needs Node.js 22 or newer.

```bash
git clone https://github.com/Robin239105/Halvane.git
cd Halvane
npm install
npm run setup
npm run dev
```

The shop is at http://localhost:3000 and the admin at http://localhost:3000/admin.

`npm run setup` creates the database, the first products and `.env.local`, which holds the admin email and a random password. Change the password from your menu, top right of the admin. Add staff in Shop > Logins.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm run build` then `npm start` | Builds and runs it for real use |
| `npm run typecheck` | Checks the types |
| `npm run activity` | Fills the admin with made-up orders, bookings and messages |
| `npm run activity clear` | Takes them out again |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app/(shop)` | Shop pages |
| `src/app/admin` | Admin pages and actions |
| `src/components` | Interface parts for the shop, admin and fitting room |
| `src/db/schema.ts` | The shape of the data |
| `src/lib` | Prices, bookings, sizing, logins and settings |
| `scripts` | Setup and starter products |

## Before going live

- Run `npm run activity clear` if you filled the admin. Made-up bookings hold real times and made-up orders count as sales.
- Set `NEXT_PUBLIC_SITE_URL` to the real https address, then build.
- Use a Node.js server with a disk that keeps its files. The database is `data/halvane.db` and uploads are in `public/uploads`. Back up both.
- Set `TZ` to the shop's time zone so booking times are right.
- Put the site behind a proxy that sets `X-Forwarded-For`. Form limits depend on it.
- Fill in the address, phone, email and social links in Shop > Shop settings. Empty ones are left out of the site.
- Have a lawyer check the pages in `src/content/legal.ts`.

Card payments and email are not included. Orders are paid on delivery or at the counter, and customers follow them on the site.

## Credits

Films are from Mixkit (Mixkit Stock Video Free License; clips 34404, 3204, 52278, 41491 and 809). Photos are from Unsplash and Pexels; sources and photographers are in `scripts/images.json`. They show other makers' garments, so replace them with photos of your own stock before selling. Jost is under the SIL Open Font License.

## Developer

Developed by [Al Amin Robin](https://alaminrobin.com).
