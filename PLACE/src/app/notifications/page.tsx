'use client';

import React from 'react';
import Sidebar from '@/components/dashboard/Sidebar';
import NotificationsPanel from '@/components/NotificationsPanel';
import { useAuth } from '@/hooks/useAuth';

export default function NotificationsPage() {
  const { user } = useAuth();
  
  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar userRole={user?.role} />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Notifications Center</h1>
            <p className="text-neutral-400">Stay updated with your latest job activities and platform updates.</p>
          </div>
          
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            {/* We reuse the NotificationsPanel here, but we could also build a more expansive view if needed */}
            <div className="w-full">
               <NotificationsPanel />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
