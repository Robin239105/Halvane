import { notFound } from "next/navigation";
/** Sends unknown URLs to the shop's own 404, inside the normal header and footer. */
export default function Missing() { notFound(); }
