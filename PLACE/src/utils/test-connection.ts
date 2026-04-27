import { supabase } from "./supabase-client";

export async function testSupabaseConnection() {
  try {
    // Try to fetch the user count
    const { data, count, error } = await supabase
      .from("users")
      .select("*", { count: "exact" });

    if (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: error.message };
    }

    return { success: true, data, count };
  } catch (err) {
    /* TODO: S28 — replace with structured logger */
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
