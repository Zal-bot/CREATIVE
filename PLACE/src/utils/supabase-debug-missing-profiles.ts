import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function debugMissingProfiles() {
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, email, role");
  if (error) {
    /* TODO: S28 — replace with structured logger */
    return;
  }
  const missingRoles = profiles?.filter((p: any) =>
    !p.role || p.role === "" || p.role === null
  );
  if (missingRoles && missingRoles.length > 0) {
    /* TODO: S28 — replace with structured logger */
  } else {
  }
}

debugMissingProfiles();
