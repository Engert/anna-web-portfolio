import "server-only";
import { cookies } from "next/headers";

// Returns true if the request comes from a logged-in admin.
// API routes call this themselves, so they stay protected even if the proxy
// were ever bypassed (like the Next.js advisory we just patched).
export async function isAdmin() {
  const password = process.env.ADMIN_PASSWORD;
  const cookieStore = await cookies(); // cookies() is async in Next.js 15 and later
  const value = cookieStore.get("admin_auth")?.value;

  // Boolean(password) matters: if ADMIN_PASSWORD were missing, both sides would be
  // undefined, and undefined === undefined is true, which would let everyone in.
  return Boolean(password) && value === password;
}