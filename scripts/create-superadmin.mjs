// Usage: npm run create-superadmin -- you@example.com 'a-strong-password'
// Reads Supabase keys from .env.local. Run AFTER applying supabase/schema.sql.
import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error("Usage: npm run create-superadmin -- <email> <password (min 8 chars)>");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (error) { console.error(error.message); process.exit(1); }

const { error: pErr } = await admin
  .from("profiles")
  .insert({ id: data.user.id, email, role: "superadmin", restaurant_id: null });
if (pErr) {
  await admin.auth.admin.deleteUser(data.user.id);
  console.error(pErr.message);
  process.exit(1);
}
console.log(`Superadmin created: ${email}. Sign in at /login`);
