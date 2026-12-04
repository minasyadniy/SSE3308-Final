
import { createClient } from "@supabase/supabase-js";

export function createServerClients() {
  const url = process.env.SUPABASE_URL;

  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY;

  const secretKey =
    process.env.SUPABASE_SECRET_KEY;

  if (!url || !publishableKey || !secretKey) {
    throw new Error(
      "Missing server-side Supabase environment variables."
    );
  }

  const options = {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  };

  const authClient = createClient(
    url,
    publishableKey,
    options
  );

  const adminClient = createClient(
    url,
    secretKey,
    options
  );

  return {
    authClient,
    adminClient,
  };
}
