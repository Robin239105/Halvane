import { CalendarDays, Package, ShoppingBag, SlidersHorizontal, Sun, UsersRound, type LucideIcon } from "lucide-react";

export type Counts = Record<"orders" | "bookings" | "reviews" | "messages" | "inventory", number>;
export type Page = { href: string; label: string; count?: keyof Counts; unit?: string; admin?: boolean };
export type Area = { label: string; key: string; icon: LucideIcon; pages: Page[] };

/** The whole admin in six areas. `admin` pages are hidden from staff here and guarded by requireAdmin on the page. */
export const AREAS: Area[] = [
  { label: "Today", key: "t", icon: Sun, pages: [{ href: "/admin", label: "Today" }] },
  { label: "Orders", key: "o", icon: ShoppingBag, pages: [
    { href: "/admin/orders", label: "Orders", count: "orders", unit: "to send" }, { href: "/admin/coupons", label: "Coupons", admin: true }] },
  { label: "Bookings", key: "b", icon: CalendarDays, pages: [
    { href: "/admin/bookings", label: "Calendar", count: "bookings", unit: "to confirm" }, { href: "/admin/services", label: "Services", admin: true }, { href: "/admin/team", label: "Team", admin: true }] },
  { label: "Products", key: "p", icon: Package, pages: [
    { href: "/admin/products", label: "Products" }, { href: "/admin/inventory", label: "Stock", count: "inventory", unit: "low or out" }, { href: "/admin/categories", label: "Categories", admin: true }] },
  { label: "People", key: "c", icon: UsersRound, pages: [
    { href: "/admin/messages", label: "Messages", count: "messages", unit: "unread" }, { href: "/admin/customers", label: "Customers" }, { href: "/admin/reviews", label: "Reviews", count: "reviews", unit: "to check" }, { href: "/admin/subscribers", label: "Subscribers", admin: true }] },
  { label: "Shop", key: "s", icon: SlidersHorizontal, pages: [
    { href: "/admin/settings", label: "Shop settings", admin: true }, { href: "/admin/journal", label: "Journal", admin: true }, { href: "/admin/logins", label: "Logins", admin: true }] },
];
export const areasFor = (admin: boolean) => AREAS.map((a) => ({ ...a, pages: a.pages.filter((p) => admin || !p.admin) })).filter((a) => a.pages.length);
export const isAt = (path: string, href: string) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));

export const CREATE: Page[] = [
  { href: "/admin/bookings/new", label: "New booking" }, { href: "/admin/products/new", label: "New product" },
  { href: "/admin/coupons/new", label: "New coupon", admin: true }, { href: "/admin/journal/new", label: "New article", admin: true },
];
