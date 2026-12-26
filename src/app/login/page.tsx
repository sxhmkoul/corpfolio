import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { displayHost, googleSignInAvailable, isSupabaseConfigured } from "@/lib/config";
import { ClaimNote } from "./claim-note";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · Corpfolio" };

/** Known error codes only: the page never echoes text from the URL. */
const ERRORS: Record<string, string> = {
  link_failed: "That sign-in link didn't work. It may have expired or been used already. Request a new one below.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
      <Link href="/" className="text-lead font-bold">
        Corpfolio
      </Link>
      <h1 className="mt-10 text-display leading-tight font-extrabold">Sign in or create your profile</h1>
      <p className="mt-2 text-body text-slate">No password. We email you a sign-in link.</p>
      <ClaimNote host={displayHost()} />
      <Suspense fallback={null}>
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const code = (await searchParams).error;
  const message = typeof code === "string" ? ERRORS[code] : undefined;
  const notice = message ? (
    <p
      role="alert"
      className="mt-6 rounded-md border border-danger-edge bg-danger-wash px-3 py-2.5 text-small text-danger"
    >
      {message}
    </p>
  ) : null;
  if (!isSupabaseConfigured()) {
    return (
      <div className="mt-8 rounded-xl border bg-card p-5">
        <p className="text-small">
          Supabase isn&apos;t set up, so Corpfolio is running in local mode with one built-in account.
        </p>
        <Link href="/app" className={`${buttonVariants({ size: "lg" })} mt-4`}>
          Continue in local mode
        </Link>
      </div>
    );
  }
  if (await getCurrentUser()) redirect("/app");
  return (
    <>
      {notice}
      <LoginForm google={googleSignInAvailable()} />
    </>
  );
}
