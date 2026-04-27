'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase-client'; // Using the named export from supabase-client

export default function TestAuthPage() {
  const [authState, setAuthState] = useState<any>({ loading: true });
  const router = useRouter();
  // Using the pre-configured supabase client

  useEffect(() => {
    const checkAuth = async () => {
      try {
        setAuthState({ loading: true });
        
        // Check session
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          setAuthState({
            loading: false,
            error: 'No active session found',
            isAuthenticated: false
          });
          return;
        }

        // Get user details
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) {
          setAuthState({
            loading: false,
            error: userError?.message || 'Failed to get user details',
            isAuthenticated: false,
            session: { exists: true, user: null }
          });
          return;
        }

        // Try to call a protected canonical feature (Edge Function)
        const { data: apiData, error: invokeError } = await supabase.functions.invoke('get-user-data');
        
        if (invokeError) {
          throw new Error(`Edge Function error: ${invokeError.message}`);
        }
        
        setAuthState({
          loading: false,
          isAuthenticated: true,
          user: {
            id: user.id,
            email: user.email,
            role: user.user_metadata?.role
          },
          session: {
            exists: true,
            accessToken: session.access_token ? 'Token exists' : 'No token',
            expiresAt: session.expires_at
          },
          apiResponse: apiData,
          raw: {
            session,
            user
          }
        });
        
      } catch (error) {
        /* TODO: S28 — replace with structured logger */
        setAuthState({
          loading: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          isAuthenticated: false,
          rawError: error
        });
      }
    };

    checkAuth();
  }, [supabase.auth]);

  if (authState.loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4 text-lg">Checking authentication state...</p>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold mb-6">Authentication Test</h1>
        
        {authState.error ? (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Authentication Error</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{authState.error}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">Authenticated Successfully</h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>You are logged in as {authState.user?.email}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gray-50 p-4 rounded-md">
            <h2 className="font-medium text-gray-900 mb-2">User Information</h2>
            <pre className="text-xs text-gray-800 overflow-auto">
              {JSON.stringify({
                isAuthenticated: authState.isAuthenticated,
                userId: authState.user?.id,
                email: authState.user?.email,
                role: authState.user?.role
              }, null, 2)}
            </pre>
          </div>

          <div className="bg-gray-50 p-4 rounded-md">
            <h2 className="font-medium text-gray-900 mb-2">Session Information</h2>
            <pre className="text-xs text-gray-800 overflow-auto">
              {JSON.stringify({
                hasSession: authState.session?.exists,
                accessToken: authState.session?.accessToken ? 'Token exists' : 'No token',
                expiresAt: authState.session?.expiresAt
              }, null, 2)}
            </pre>
          </div>
        </div>

        <div className="mt-6 bg-gray-50 p-4 rounded-md">
          <h2 className="font-medium text-gray-900 mb-2">API Response</h2>
          <pre className="text-xs text-gray-800 overflow-auto max-h-96">
            {JSON.stringify(authState.apiResponse || { message: 'No API response' }, null, 2)}
          </pre>
        </div>

        <div className="mt-6 flex space-x-4">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
          >
            Refresh
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-white border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
