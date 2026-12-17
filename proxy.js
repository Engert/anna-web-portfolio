import { NextResponse } from "next/server";

export function proxy(request) {
  const auth = request.cookies.get("admin_auth")?.value;

  // Logged in: let the request through.
  // The first condition blocks everyone if ADMIN_PASSWORD is missing,
  // instead of letting everyone in (undefined === undefined is true).
  if (process.env.ADMIN_PASSWORD && auth === process.env.ADMIN_PASSWORD) {
    return NextResponse.next();
  }

  // Not logged in and calling an API route: refuse with 401 Unauthorized.
  // A redirect to a login page only makes sense for a person in a browser, not for a script.
  if (request.nextUrl.pathname.startsWith("/api")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Not logged in and visiting a page: send them to the login page
  return NextResponse.redirect(new URL("/login", request.url));
}

// Paths that require login. Everything else (gallery, CV, the login page itself) stays public.
// "/admin/:path*" covers /admin and anything below it, such as /admin/news later.
export const config = {
    matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/upload",
    "/api/upload-detail",
    "/api/delete",
    "/api/delete-detail",
    "/api/reorder",
  ],
};