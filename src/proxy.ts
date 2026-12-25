import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { REPEAT_OPEN_HEADER } from "@/lib/open-tracking";
import { currentUsernameFor, publishedProfileExists, shareLinkExists } from "@/lib/store/exists";

/** "/name" or "/name/s/token": the shapes of a public profile and a private link. */
const PROFILE_SHAPE = /^\/([^/]+)(?:\/s\/([^/]+))?\/?$/;
const USERNAME = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;
const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;

/** Top-level routes that are not usernames. Kept in step with RESERVED_USERNAMES. */
const APP_ROUTES = new Set(["app", "login", "auth", "preview", "demo", "dev", "media", "opengraph-image"]);

/**
 * An address no route answers, so Next serves its prerendered not-found page: a real 404 whose first HTML
 * already says so. A page calling notFound() sends either a 200 or an empty first HTML.
 */
const NO_ROUTE = "/not-found/no/such/page";

/** Files under a profile address. They forward from a former address like the page does. */
const PROFILE_FILE = /^\/([^/]+)\/(?:resume\.pdf|contact\.vcf|card\.png|s\/([^/]+)\/(?:resume\.pdf|card\.png))$/;

/** Files served from the site root. Any other dotted name is not a profile and gets a 404. */
const ROOT_FILES = /^(favicon\.ico|robots\.txt|sitemap\.xml|manifest\.webmanifest|(apple-)?icon[\w-]*\.\w+)$/;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public profiles and private links: answer a missing one with a real 404
  // before the page starts streaming (a streamed notFound() can only send 200).
  const match = PROFILE_SHAPE.exec(pathname);
  if (match && !APP_ROUTES.has(match[1]) && !ROOT_FILES.test(match[1])) {
    const [, username, token] = match;
    const wellFormed = USERNAME.test(username) && (token === undefined || TOKEN.test(token));
    const exists =
      wellFormed && (token ? await shareLinkExists(username, token) : await publishedProfileExists(username));
    if (!exists) {
      const moved =
        wellFormed &&
        (await forwardFormer(request, username, (current) =>
          token ? shareLinkExists(current, token) : publishedProfileExists(current),
        ));
      return moved || NextResponse.rewrite(new URL(NO_ROUTE, request.url));
    }
    return token ? markRepeatOpen(request, token) : NextResponse.next();
  }

  // The résumé, contact file and preview images at a former address forward too.
  const file = PROFILE_FILE.exec(pathname);
  if (file && USERNAME.test(file[1]) && !APP_ROUTES.has(file[1])) {
    const token = file[2];
    const moved = await forwardFormer(request, file[1], (current) =>
      token ? shareLinkExists(current, token) : publishedProfileExists(current),
    );
    return moved || NextResponse.next();
  }

  return refreshSession(request);
}

/** How long browsers and caches may keep a forward. Short, because an owner can move back to a former address. */
const FORWARD_MAX_AGE_SECONDS = 5 * 60;

/**
 * A former address forwards permanently to the owner's current one, keeping the rest of the path
 * and the query, so links already shared or printed keep working. Returns null when the name is
 * not a former address, its account was deleted, or `opens` says the destination would not open,
 * such as a site that is turned off: the forward would only reveal the new address.
 */
async function forwardFormer(request: NextRequest, former: string, opens: (current: string) => Promise<boolean>) {
  const current = await currentUsernameFor(former);
  if (!current || current === former || !(await opens(current))) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/${current}${url.pathname.slice(former.length + 1)}`;
  const response = NextResponse.redirect(url, 308);
  response.headers.set("Cache-Control", `public, max-age=${FORWARD_MAX_AGE_SECONDS}`);
  return response;
}

const REPEAT_WINDOW_SECONDS = 30 * 60;

/**
 * One reader reloading a private link is one open, not ten. A short-lived
 * cookie scoped to the link marks repeat visits from the same browser; the
 * page reads the header set here and skips recording them.
 */
function markRepeatOpen(request: NextRequest, token: string) {
  const name = `cf_open_${token.slice(0, 12)}`;
  const headers = new Headers(request.headers);
  const repeat = request.cookies.has(name);
  if (repeat) headers.set(REPEAT_OPEN_HEADER, "1");
  else headers.delete(REPEAT_OPEN_HEADER); // never trust the client to send it
  const response = NextResponse.next({ request: { headers } });
  if (!repeat) {
    response.cookies.set(name, "1", {
      maxAge: REPEAT_WINDOW_SECONDS,
      path: request.nextUrl.pathname,
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
  }
  return response;
}

/** Refreshes the Supabase session cookie in the signed-in area and sends signed-out visitors to /login. */
async function refreshSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && request.nextUrl.pathname.startsWith("/app")) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    const redirect = NextResponse.redirect(login);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    "/app/:path*",
    "/preview",
    "/preview/library",
    "/login",
    "/auth/:path*",
    "/:username",
    "/:username/s/:token",
    "/:username/resume.pdf",
    "/:username/contact.vcf",
    "/:username/card.png",
    "/:username/s/:token/:file",
  ],
};
