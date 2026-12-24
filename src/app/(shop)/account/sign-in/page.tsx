import { currentUser } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "./sign-in";
export const metadata: Metadata = { title: "Sign in or create an account", robots: { index: false } };
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentUser()) redirect("/account");
  return <SignIn next={(await searchParams).next} />;
}
