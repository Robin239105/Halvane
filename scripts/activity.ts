/**
 * Fills the admin with made-up orders, bookings and messages dated around today, or removes them with `clear`.
 * Every row uses an @example.com address, a domain no real customer can have. That is how they are found again.
 */
import { like } from "drizzle-orm";
import { db, schema } from "../src/db/index";
import { makeRef } from "../src/lib/booking";
import { getSettings } from "../src/lib/settings";

const { orders, orderItems, bookings, messages, subscribers, services, staff, products, variants, productImages } = schema;
const MINE = "%@example.com", HOUR = 36e5;
const PEOPLE: [string, string, string, string, string][] = [
  ["Maya Lindqvist", "Storgatan 14", "Gothenburg", "411 24", "Sweden"], ["Tom Okafor", "27 Mare Street", "London", "E8 3RH", "United Kingdom"],
  ["Priya Raman", "480 Clinton Avenue", "Brooklyn", "11238", "United States"], ["Elena Rossi", "Via Savona 33", "Milan", "20144", "Italy"],
  ["Jonas Weber", "Oranienstrasse 61", "Berlin", "10969", "Germany"], ["Aisha Khan", "9 Hockley Road", "Birmingham", "B18 5NN", "United Kingdom"],
  ["Lucas Moreau", "18 rue Oberkampf", "Paris", "75011", "France"], ["Hannah Clarke", "3 Leith Walk", "Edinburgh", "EH6 8LN", "United Kingdom"],
  ["Diego Alvarez", "Calle Fuencarral 92", "Madrid", "28004", "Spain"], ["Sofia Nilsen", "Thorvald Meyers gate 40", "Oslo", "0552", "Norway"],
  ["Ben Carter", "1120 Valencia Street", "San Francisco", "94110", "United States"], ["Yuki Tanaka", "2-11 Daikanyama", "Tokyo", "150-0034", "Japan"],
  ["Amara Obi", "55 Grafton Street", "Dublin", "D02 X658", "Ireland"], ["Leo Fischer", "Lindengasse 22", "Vienna", "1070", "Austria"],
  ["Nora Haddad", "71 Queen Street West", "Toronto", "M5H 2M5", "Canada"], ["Marcus Bell", "214 Smith Street", "Melbourne", "3066", "Australia"],
];
const mail = (name: string) => `${name.toLowerCase().replace(" ", ".")}@example.com`;
const phone = (i: number) => `+1 555 010 0${100 + i}`;
/** The same figures on every run. */
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)];

db.transaction((tx) => {
  for (const t of [orders, bookings, messages, subscribers]) tx.delete(t).where(like(t.email, MINE)).run();
  if (process.argv[2] === "clear") return;

  const s = getSettings(), now = Date.now();
  const all = tx.select().from(products).all().filter((p) => p.status === "active"), photos = tx.select().from(productImages).orderBy(productImages.sort).all();
  const stock = tx.select().from(variants).all().filter((v) => v.stock > 0);
  // A few pieces sell better than the rest.
  const popular = [...all].reverse().slice(0, 8);
  const order = (status: (typeof orders.$inferInsert)["status"], hoursAgo: number, who = pick(PEOPLE)) => {
    const collect = status === "ready" || (status !== "shipped" && rnd() < 0.3), lines = new Map<number, typeof orderItems.$inferInsert>();
    for (let n = 1 + Math.floor(rnd() * 3); n > 0; n--) {
      const p = pick(rnd() < 0.55 ? popular : all), v = pick(stock.filter((x) => x.productId === p.id));
      if (!v) continue;
      const image = (photos.find((i) => i.productId === p.id && i.color === v.color) ?? photos.find((i) => i.productId === p.id))?.url ?? "";
      lines.set(v.id, { orderId: 0, productId: p.id, variantId: v.id, name: p.name, size: v.size, color: v.color, image, priceCents: p.priceCents, qty: 1 });
    }
    if (!lines.size) return;
    const subtotalCents = [...lines.values()].reduce((n, l) => n + l.priceCents * l.qty, 0), shippingCents = collect || subtotalCents >= s.freeShippingOverCents ? 0 : s.shippingCents;
    const [name, line1, city, postcode, country] = who;
    const { id } = tx.insert(orders).values({
      number: makeRef("HV"), email: mail(name), name, phone: phone(PEOPLE.indexOf(who)), fulfilment: collect ? "collect" : "delivery", address: collect ? null : { line1, city, postcode, country },
      payment: collect ? "in_store" : "on_delivery", status, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents,
      note: !collect && rnd() < 0.15 ? "Please leave it with the neighbour if I am out." : "", createdAt: new Date(now - hoursAgo * HOUR),
    }).returning({ id: orders.id }).get();
    for (const l of lines.values()) tx.insert(orderItems).values({ ...l, orderId: id }).run();
  };
  // Older first, so ids run with time. Two months of trade, slowly picking up.
  for (let day = 59; day >= 3; day--) for (let n = Math.floor(rnd() * (3.6 - day / 24)) + (rnd() < 0.45 ? 1 : 0); n > 0; n--) order(rnd() < 0.05 ? "cancelled" : rnd() < 0.04 ? "returned" : "completed", day * 24 + rnd() * 12);
  order("shipped", 70); order("shipped", 52); order("ready", 44); order("shipped", 30); order("ready", 27);
  order("packing", 22, PEOPLE[3]); order("packing", 17, PEOPLE[6]); order("packing", 9, PEOPLE[5]);
  order("new", 6.2, PEOPLE[14]); order("new", 3.4, PEOPLE[2]); order("new", 1.5, PEOPLE[1]); order("new", 0.4, PEOPLE[0]);

  const jobs = tx.select().from(services).all().filter((x) => x.active), team = tx.select().from(staff).all().filter((x) => x.active), today = new Date();
  for (let o = -6; o <= 9; o++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + o), h = s.hours[d.getDay()];
    if (h.closed) continue;
    const date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
    for (const who of team) {
      const mine = jobs.filter((j) => who.departments.includes(j.department));
      if (!mine.length) continue;
      const taken = tx.select().from(bookings).all().filter((b) => b.staffId === who.id && b.date === date && b.status !== "cancelled");
      for (let at = h.open + 30 * Math.floor(rnd() * 3); ;) {
        const job = pick(mine), end = at + job.durationMin;
        if (end > h.close) break;
        if (!taken.some((b) => b.startMin < end && b.endMin > at)) {
          const [name] = pick(PEOPLE);
          tx.insert(bookings).values({
            ref: makeRef("VS"), serviceId: job.id, staffId: who.id, date, startMin: at, endMin: end, name, email: mail(name), phone: phone(PEOPLE.findIndex((p) => p[0] === name)),
            note: rnd() < 0.2 ? "It is for a wedding, so I need it before the weekend." : "", status: o < 0 ? (rnd() < 0.1 ? "no_show" : "completed") : o > 0 && rnd() < 0.09 ? "pending" : "confirmed", createdAt: new Date(now - (4 + rnd() * 90) * HOUR),
          }).run();
        }
        at = Math.ceil((end + 30 + 30 * Math.floor(rnd() * 5)) / 30) * 30;
      }
    }
  }

  ([
    ["Hannah Clarke", "The slip dress is lovely but a size too big. Can I swap it for a small in the same colour?", 5, false],
    ["Ben Carter", "Six of us need suits taken in for a wedding in March. Can we all come on the same day?", 20, false],
    ["Nora Haddad", "Do the Chelsea boots run true to size? I am usually between a 39 and a 40.", 28, false],
    ["Marcus Bell", "Thank you for sorting the parcel so quickly. It arrived this morning.", 75, true],
  ] as const).forEach(([name, body, hours, handled]) => tx.insert(messages).values({ name, email: mail(name), body, handled, createdAt: new Date(now - hours * HOUR) }).run());
  PEOPLE.slice(0, 11).forEach(([name], i) => tx.insert(subscribers).values({ email: mail(name), createdAt: new Date(now - (i + 1) * 60 * HOUR) }).run());
});
const [o, b, m] = [await db.$count(orders), await db.$count(bookings), await db.$count(messages)];
console.log(`${process.argv[2] === "clear" ? "Made-up activity removed." : "Admin filled."} Now ${o} orders, ${b} bookings, ${m} messages.`);
