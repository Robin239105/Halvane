import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/site/logo";
import { currentUser } from "@/lib/auth";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const user = await currentUser();
  if (user && user.role !== "customer") redirect("/admin");
  return (
    <main className="night grid min-h-dvh bg-paper lg:grid-cols-[minmax(26rem,2fr)_3fr]">
      <div className="flex flex-col p-6 sm:p-10">
        <Logo className="max-w-40 text-lacquer" />
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="display text-4xl">Shop desk</h1>
          <p className="mt-3 mb-8 text-soft">For the people who run Halvane.</p>
          {process.env.ADMIN_PASSWORD ? <LoginForm /> : <p>The admin is closed. To open it, set <code>ADMIN_PASSWORD</code> in the environment variables and deploy again.</p>}
        </div>
        <Link href="/" className="self-start text-sm font-medium text-soft underline underline-offset-4 hover:text-ink">Go to the shop</Link>
      </div>
      <div className="relative max-lg:hidden"><Image src="/images/site/store-rail.webp" alt="" fill preload sizes="60vw" className="object-cover" /></div>
    </main>
  );
}
