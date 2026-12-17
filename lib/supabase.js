import { createClient } from "@supabase/supabase-js";

// Public client: uses the anon key, so it can only do what the RLS policies allow (read).
// Safe to use anywhere. For writes, see lib/supabase-admin.js.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
