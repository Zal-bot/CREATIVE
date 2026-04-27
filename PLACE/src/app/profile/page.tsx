'use client';

import React from 'react';
import ProfileCard from '@/components/Profile/ProfileCard';
import AboutSection from '@/components/Profile/AboutSection';
import StatsCard from '@/components/Profile/StatsCard';
import RecentActivity from '@/components/Profile/RecentActivity';
import Sidebar from '@/components/dashboard/Sidebar';

const ProfilePage = () => {
  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar />
      <main className="flex-1 flex-col overflow-y-auto p-6 lg:p-8">
        <h1 className="text-3xl font-bold mb-8 text-white">Your Profile</h1>
        <div className="flex flex-col md:flex-row gap-8 w-full max-w-5xl mx-auto">
          <div className="flex flex-col gap-8 w-full md:w-1/3">
            <ProfileCard />
            <StatsCard />
          </div>
          <div className="flex flex-col gap-8 w-full md:w-2/3">
            <AboutSection />
            <RecentActivity />
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;