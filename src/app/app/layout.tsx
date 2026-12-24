import Link from "next/link";
import { Suspense } from "react";
import { SkipLink } from "@/components/skip-link";
import { Toaster } from "@/components/ui/sonner";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";
import { AppNav } from "./nav";
import { signOut } from "./actions";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="app-bar sticky top-0 z-20">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-6 sm:px-6">
          <Link
            href="/app"
            aria-label="Corpfolio"
            className="-mr-3 flex h-14 min-w-9 shrink-0 items-center pr-3 text-lead font-extrabold tracking-[-0.02em] text-white"
          >
            C<span className="max-sm:hidden">orpfolio</span>
          </Link>
          <AppNav />
          <div className="ml-auto hidden text-small text-on-ink-muted md:block">
            <Suspense fallback={null}>
              <Account />
            </Suspense>
          </div>
        </div>
      </header>
      {!isSupabaseConfigured() && (
        <p className="border-b border-signal-edge bg-signal-wash px-4 py-2 text-center text-caption">
          Local mode: your data is saved in a file on this computer. Add Supabase keys to <code>.env.local</code> for
          real accounts.
        </p>
      )}
      <div id="content" tabIndex={-1} className="outline-none">
        {children}
      </div>
      <Toaster />
    </div>
  );
}

async function Account() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <form action={signOut} className="flex items-center gap-3">
      <span>{user.email}</span>
      {isSupabaseConfigured() && (
        <button className="px-3 py-1.5 font-semibold text-white transition-colors hover:bg-white/10" type="submit">
          Sign out
        </button>
      )}
    </form>
  );
}
