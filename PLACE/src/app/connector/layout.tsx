'use client';

import Sidebar from '@/components/dashboard/Sidebar';
import React from 'react';

export default function ConnectorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar />
      <main className="flex-1 flex-col overflow-auto p-6">
        {children}
      </main>
    </div>
  );
}
