"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase-client";

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Try both hash and query params
        let params: URLSearchParams;
        if (window.location.hash) {
          params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        } else {
          params = new URLSearchParams(window.location.search);
        }
        
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");

        if (!access_token || !refresh_token) {
          throw new Error("No tokens found in URL");
        }

        // Set the session
        await supabase.auth.setSession({ access_token, refresh_token });
        
        // Get the user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) throw userError || new Error("No user found");

        // Check if user record exists in users table
        let { data: userRecord, error: userError2 } = await supabase
          .from('users')
          .select('*')
          .eq('auth_id', user.id)
          .single();


        if (userError2 || !userRecord) {
          /* TODO: S28 — replace with structured logger */
          router.replace("/login");
          return;
        }

        // Log the final user before navigation

        router.replace("/dashboard");
      } catch (err: any) {
        setError(err.message || "Unknown error");
      }
    };
    handleCallback();
  }, [router]);

  if (error) {
    return <div className="flex min-h-screen items-center justify-center text-red-600">{error}</div>;
  }

  return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
} 