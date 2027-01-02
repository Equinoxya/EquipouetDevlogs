import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return new NextResponse("Supabase is not configured (see .env.example).", { status: 503 });
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    },
  );

  // Refreshes the token if needed. Don't put anything between createServerClient and this call.
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  const isAdminArea = pathname === "/equipouet" || pathname.startsWith("/equipouet/");
  if (isAdminArea && pathname !== "/equipouet/login" && !data?.claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/equipouet/login";
    return NextResponse.redirect(url);
  }

  const isBetaArea = pathname === "/beta" || pathname.startsWith("/beta/");
  const isBetaLogin = pathname === "/beta/login" || pathname.startsWith("/beta/login/");
  if (isBetaArea && !isBetaLogin && !data?.claims) {
    return NextResponse.redirect(new URL("/beta/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/equipouet", "/equipouet/:path*", "/beta", "/beta/:path*"],
};
