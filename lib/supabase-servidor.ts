import { createClient } from "@supabase/supabase-js";

// Solo para el servidor: estas variables nunca llevan NEXT_PUBLIC_
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error("Faltan las variables SUPABASE_URL o SUPABASE_SECRET_KEY");
}

export const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});