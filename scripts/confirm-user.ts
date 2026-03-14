import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL;
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] ?? process.env.FORTRESS_EMAIL;

if (!url) throw new Error("Missing VITE_SUPABASE_URL in .env");
if (!serviceRole) {
  throw new Error(
    "Missing SUPABASE_SERVICE_ROLE_KEY in .env. This is a server-only key; never expose it to the frontend.",
  );
}
if (!email) {
  throw new Error("Pass an email: pnpm confirm:user you@example.com");
}

const admin = createClient(url, serviceRole, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const { data, error } = await admin.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});

if (error) throw new Error(error.message);

const user = data.users.find(
  (candidate) => candidate.email?.toLowerCase() === email.toLowerCase(),
);

if (!user) {
  throw new Error(`No auth user found for ${email}`);
}

const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
  email_confirm: true,
});

if (updateError) throw new Error(updateError.message);

console.log(`Confirmed ${email} (${user.id}).`);
