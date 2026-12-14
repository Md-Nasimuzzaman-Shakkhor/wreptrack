import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Pages that need a signed-in user. The pages themselves ALSO verify the user (proxy is only an optimistic check). */
const PROTECTED = [
  "/home",
  "/workout",
  "/exercises",
  "/progress",
  "/friends",
  "/profile",
  "/gyms",
  "/onboarding",
];

export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

  // Not configured yet: let public pages work, send protected pages to login.
  if (!env) {
    return isProtected ? NextResponse.redirect(new URL("/login", request.url)) : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, { ...options, httpOnly: true }),
        );
      },
    },
  });

  // Verifies the JWT signature and refreshes the session cookie when needed.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && isProtected) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  if (signedIn && path === "/login") {
    // The JWT can outlive its session (password changed, user deleted, session revoked). Ask the auth
    // server before bouncing to /home, otherwise /login -> /home -> /login loops forever.
    const { data: live } = await supabase.auth.getUser();
    if (live.user) return NextResponse.redirect(new URL("/home", request.url));
    await supabase.auth.signOut({ scope: "local" }); // clears the dead cookies via setAll
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|sw\\.js$|offline\\.html$|icons/|exercises/.+\\.svg$).*)",
  ],
};
