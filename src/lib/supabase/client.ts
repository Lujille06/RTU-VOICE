import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const createClient = () => {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase browser client configuration is missing.");
  }
  if (supabaseKey.startsWith("sb_secret_")) {
    throw new Error("A Supabase secret key cannot be used in the browser. Use a publishable key.");
  }

  return createBrowserClient(supabaseUrl, supabaseKey);
};