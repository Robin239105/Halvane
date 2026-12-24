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
| Data | SQLite in memory with better-sqlite3 and Drizzle ORM, nothing to host |
| Validation | Zod |
| Bag and saved pieces | Zustand |
| Icons and type | Lucide, Jost |
| Hosting | Vercel |

## Put it on Vercel

1. In Vercel, choose **Add New > Project** and import this repository.
2. To open the admin, add one environment variable: `ADMIN_PASSWORD`, with a password of your choice.
3. Press **Deploy**.

There is no database, file storage or other service to connect, and no build setting to change. The photos and films are in this repository.

The admin is at `/admin`. The email is `admin@halvane.test`, unless you set `ADMIN_EMAIL`. Without a password the shop works and the admin stays closed.

## How the data works

This is a showcase, so nothing is stored for good. The server builds the whole shop in memory when it starts, from `src/db/seed`: products, services, articles, and two months of made-up orders and bookings dated around today.

Everything can be tried: placing an order, booking a visit, editing a product. Changes last until the server restarts, then the shop is back as it was. On Vercel that happens by itself after a quiet spell.

To change the shop for good, edit the files in `src/db/seed`, add photos to `public/images` and push.

## Run it on your computer

Needs Node.js 22 or newer.

```bash
git clone https://github.com/Robin239105/Halvane.git
cd Halvane
npm install
npm run dev
```

The shop is at http://localhost:3000. For the admin, copy `.env.example` to `.env.local`, set `ADMIN_PASSWORD` and restart.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm run build` then `npm start` | Builds and runs it as on Vercel |
| `npm run typecheck` | Checks the types |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app/(shop)` | Shop pages |
| `src/app/admin` | Admin pages and actions |
| `src/components` | Interface parts for the shop, admin and fitting room |
| `src/db/seed` | Products, services, articles and the made-up orders |
| `src/db/schema.ts` | The shape of the data |
| `src/lib` | Prices, bookings, sizing, logins and settings |
| `public` | Photos and films |

## Credits

Films are from Mixkit (Mixkit Stock Video Free License; clips 34404, 3204, 52278, 41491 and 809). Photos are from Unsplash and Pexels; sources and photographers are in `src/db/seed/images.json`. They show other makers' garments, so replace them with photos of your own stock before selling. Jost is under the SIL Open Font License.

## Developer

Developed by [Al Amin Robin](https://alaminrobin.com).
