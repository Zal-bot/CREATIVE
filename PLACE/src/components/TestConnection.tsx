'use client';

import { useEffect, useState } from 'react';
import { testSupabaseConnection } from '@/utils/test-connection';

export default function TestConnection() {
  const [status, setStatus] = useState<{
    success?: boolean;
    error?: string;
    data?: any;
  }>({});

  useEffect(() => {
    async function checkConnection() {
      const result = await testSupabaseConnection();
      setStatus(result);
    }
    checkConnection();
  }, []);

  return (
    <div className="p-4 rounded-lg border">
      <h2 className="text-lg font-semibold mb-2">Supabase Connection Status</h2>
      {status.success ? (
        <div className="text-green-600">
          ✓ Connected to Supabase successfully!
        </div>
      ) : status.error ? (
        <div className="text-red-600">
          ✗ Connection Error: {status.error}
        </div>
      ) : (
        <div className="text-gray-600">
          Checking connection...
        </div>
      )}
    </div>
  );
} 