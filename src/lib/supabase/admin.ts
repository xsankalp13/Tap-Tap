import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Secret-key (legacy: service_role) client. Bypasses RLS: only use after you've verified the caller. */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY)!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
