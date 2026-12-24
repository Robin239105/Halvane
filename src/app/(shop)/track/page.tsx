import { PageHead } from "@/components/site/page-head";
import type { Metadata } from "next";
import { TrackForm } from "./track-form";
export const metadata: Metadata = { title: "Track an order or booking", description: "Check an order or a booking with its number and your email address.", alternates: { canonical: "/track" } };
export default function TrackPage() { return <><PageHead title="Find your order or booking"><p>Order numbers start with CB. Booking references start with VS.</p></PageHead><TrackForm /></>; }
