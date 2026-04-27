"use client";
import { useEffect, useRef, useState } from "react";
import {
  AuthChangeEvent,
  AuthError,
  Session,
  User,
} from "@supabase/supabase-js";
import { supabase } from "@/utils/supabase-client";
import { useRouter } from "next/navigation";

// Define a more specific user type that includes our custom profile data
export interface UserWithProfile extends User {
  role?: "creator" | "connector";
  display_name?: string;
  bio?: string;
  portfolio_url?: string;
  experience_level?: string;
  profile_image_url?: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<UserWithProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const processingPendingRoleRef = useRef(false);
  const isProcessingInitialSignIn = useRef(false);

  const supabaseAuthTokenKey =
    `sb-${process.env.NEXT_PUBLIC_SUPABASE_PROJECT_REF}-auth-token`;

  useEffect(() => {
  }, [loading]);

  const logLocalStorage = (stage: string) => {
    try {
      const value = localStorage.getItem(supabaseAuthTokenKey);

      if (value === "[object Object]") {
        /* TODO: S28 — replace with structured logger */
      }
    } catch (e) {
      /* TODO: S28 — replace with structured logger */
    }
  };

  const fetchAndSetUserWithProfile = async (
    userToFetch: User | null,
    currentSession: Session | null,
  ) => {
    logLocalStorage("Before fetchAndSetUserWithProfile");
    setSession(currentSession);
    if (!userToFetch) {
      setUser(null);
      setLoading(false);
      return;
    }

    const { data: userRecord, error: userError } = await supabase
      .from("users")
      .select(
        "id, role, email, display_name, bio, portfolio_url, experience_level, profile_image_url",
      )
      .eq("auth_id", userToFetch.id)
      .single();

    if (userError || !userRecord) {
      if (userError) {
        /* TODO: S28 — replace with structured logger */
      } else {
        /* TODO: S28 — replace with structured logger */
      }
      // If the profile (with role) can't be fetched, we cannot proceed.
      // Set user to null to treat them as logged out, preventing access to role-based routes.
      setUser(null);
      setLoading(false);
      /* TODO: S28 — replace with structured logger */
      return;
    }

    // Profile was found, create the complete user object.
    const updatedUser: UserWithProfile = { ...userToFetch, ...userRecord };
    setUser(updatedUser);

    setLoading(false);
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, currentSession: Session | null) => {
        logLocalStorage(`onAuthStateChange start - event: ${event}`);
        setSession(currentSession);

        const user = currentSession?.user;

        if (event === "SIGNED_IN") {
          if (!user) {
            /* TODO: S28 — replace with structured logger */
            setLoading(false);
            return;
          }
          const token = currentSession.access_token;
          const pendingRole = localStorage.getItem("pendingRole");
          const pendingExtraFieldsString = localStorage.getItem(
            "pendingExtraFields",
          );
          let roleAssignmentAttempted = false;
          let roleAssignedSuccessfully = false;

          if (pendingRole && token && !processingPendingRoleRef.current) {
            isProcessingInitialSignIn.current = true;
            roleAssignmentAttempted = true;
            processingPendingRoleRef.current = true;
            localStorage.removeItem("pendingRole");
            localStorage.removeItem("pendingExtraFields");
            let fieldsToAssign;
            if (pendingExtraFieldsString) {
              try {
                fieldsToAssign = JSON.parse(pendingExtraFieldsString);
              } catch (e) {
                /* TODO: S28 — replace with structured logger */
              }
            }
            try {
              await assignRole(
                user.id,
                pendingRole as "creator" | "connector",
                token,
                fieldsToAssign,
              );

              roleAssignedSuccessfully = true;
            } catch (err) {
              /* TODO: S28 — replace with structured logger */
              setUser(null);
              setLoading(false);
              processingPendingRoleRef.current = false;
              isProcessingInitialSignIn.current = false;
              return;
            } finally {
              processingPendingRoleRef.current = false;
            }
          }

          if (!roleAssignmentAttempted || roleAssignedSuccessfully) {
            await fetchAndSetUserWithProfile(user, currentSession);
          } else {
            setUser(null);
            setLoading(false);
          }

          if (roleAssignmentAttempted) {
            isProcessingInitialSignIn.current = false;
          }
        } else if (event === "INITIAL_SESSION") {
          if (isProcessingInitialSignIn.current) {
            if (!user && loading) {
              setLoading(false);
            }
          } else if (user) {
            await fetchAndSetUserWithProfile(user, currentSession);
          } else {
            setUser(null);
            setLoading(false);
          }
        } else if (event === "SIGNED_OUT") {
          setUser(null);
          setSession(null);
          setLoading(false);
          isProcessingInitialSignIn.current = false;
          router.replace("/");
        } else if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          if (user) {
            await fetchAndSetUserWithProfile(user, currentSession);
          } else {
            if (loading) setLoading(false);
          }
        } else if (!user) {
          setUser(null);
          setLoading(false);
        }
      },
    );
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setLoading(false);
        throw error;
      }
      if (data.user && data.session) {
        let { data: userRecordForRedirect } = await supabase
          .from("users")
          .select("id, role")
          .eq("auth_id", data.user.id)
          .single();
        if (
          userRecordForRedirect?.role === "creator" ||
          userRecordForRedirect?.role === "connector"
        ) {
          router.replace("/dashboard");
        }
      } else {
        setLoading(false);
      }
      return { data, error: null };
    } catch (error: unknown) {
      setLoading(false);
      return { data: null, error };
    }
  };

  const assignRole = async (
    userId: string,
    role: "creator" | "connector",
    token: string,
    extraFields?: Record<string, unknown>,
  ) => {
    const functionsUrl = process.env.NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL;
    if (!functionsUrl) throw new Error("Supabase functions URL not set");
    const res = await fetch(`${functionsUrl}/assign-role`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId, role, ...extraFields }),
    });
    if (!res.ok) {
      const result = await res.json();
      throw new Error(result.error || "Role assignment failed");
    }
  };

  const signUp = async (
    email: string,
    password: string,
    role: "creator" | "connector",
    extraFields?: Record<string, unknown>,
  ) => {
    try {
      setLoading(true);
      localStorage.removeItem(supabaseAuthTokenKey);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) {
        setLoading(false);
        throw error;
      }
      if (!data.session && data.user) {
        localStorage.setItem("pendingRole", role);
        if (extraFields) {
          localStorage.setItem(
            "pendingExtraFields",
            JSON.stringify(extraFields),
          );
        }
        setLoading(false);
        return { data, error: null, needsConfirmation: true };
      }
      if (data.session && data.user) {
        const token = data.session.access_token;
        try {
          const storedExtraFieldsString = localStorage.getItem(
            "pendingExtraFields",
          );
          const fieldsToAssign = extraFields ??
            (storedExtraFieldsString
              ? JSON.parse(storedExtraFieldsString)
              : undefined);
          await assignRole(data.user.id, role, token, fieldsToAssign);
          localStorage.removeItem("pendingRole");
          localStorage.removeItem("pendingExtraFields");
          await fetchAndSetUserWithProfile(data.user, data.session);
          if (role === "creator" || role === "connector") {
            router.replace("/dashboard");
          }
        } catch (err) {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
      return { data, error: null };
    } catch (error) {
      setLoading(false);
      return { data: null, error: error as AuthError };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as AuthError };
    }
  };

  return {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    assignRole,
  };
};
