// src/utils/get-user.ts
import { createClient } from './supabase/server'; // Import the new centralized client
import { Database } from '@/types/database/database'; // Import Database type from the correct path
// Consider moving AuthenticatedUser to a central types file e.g., '@/types/auth.ts'
// For now, we'll keep it here if not already moved.

// Define a more specific user type if possible, including role and other details
// This is a placeholder, adjust according to your actual user data structure
export interface AuthenticatedUser {
  id: string;
  email?: string;
  role: 'creator' | 'connector' | string | null; // Allow string for flexibility if roles can expand
  full_name?: string | null;
  avatar_url?: string | null;
  // Add any other user properties you expect from supabase.auth.getUser() and your profiles table
  [key: string]: any; // Allow other properties from Supabase user object
}

export async function getUser(): Promise<AuthenticatedUser | null> {
  const supabase = createClient(); // Use the centralized client from ./supabase/server

  try {
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      /* TODO: S28 — replace with structured logger */
      return null;
    }
    if (!authUser) {
      return null;
    }

    // Fetch additional user details from your 'users' or 'profiles' table
    // The 'conversations/route.ts' expects 'role', 'full_name', 'avatar_url'
    const { data: userProfile, error: profileError } = await supabase
      .from('users') // Assuming your table is named 'users'
      .select('role, full_name, avatar_url') 
      .eq('id', authUser.id)
      .single();

    if (profileError) {
      /* TODO: S28 — replace with structured logger */
      // Return the auth user data even if profile fetch fails, with profile fields as null/undefined
      // The calling code in conversations/route.ts needs to handle potentially missing profile data
      return { 
        ...authUser,
        role: null, 
        full_name: null, 
        avatar_url: null 
      } as AuthenticatedUser;
    }

    return { ...authUser, ...userProfile } as AuthenticatedUser;

  } catch (e: any) {
    /* TODO: S28 — replace with structured logger */
    return null;
  }
}
