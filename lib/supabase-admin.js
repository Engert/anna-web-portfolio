// Stops the build with a clear error if this file is ever imported into browser code.
// The service role key bypasses all RLS policies, so it must only ever run on the server.
import "server-only";
import { createClient } from "@supabase/supabase-js";

// Admin client: full read/write access. Used only by the API routes that change data.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
