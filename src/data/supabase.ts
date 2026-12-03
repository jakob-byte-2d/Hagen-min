import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// URL og publiserbar nøkkel er offentlige og ligger i .env. Tilgangen styres av RLS.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const nokkel = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const harDatabase = Boolean(url && nokkel);

export const supabase = createClient<Database>(url ?? "http://localhost", nokkel ?? "mangler", {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
