import type { Department } from "@/db/schema";
export const DEPT: Record<Department, { name: string; line: string; image: string; alt: string }> = {
  tailoring: { name: "Tailoring", line: "Hems, waists, sleeves and the occasional rescue. We pin it on you, then make it yours.", image: "/images/site/dept-atelier.webp", alt: "Tailor pinning a garment on a dress form" },
  styling: { name: "Personal styling", line: "One stylist, a private fitting room and pieces picked for you before you arrive.", image: "/images/site/svc-styling.webp", alt: "Woman choosing a garment from a rail of clothes" },
};
