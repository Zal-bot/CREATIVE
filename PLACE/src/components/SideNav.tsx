'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Briefcase, Pencil, Users, MessageSquare, User, Settings } from 'lucide-react';

const SideNav = () => {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', icon: <LayoutGrid size={20} />, label: 'Dashboard' },
    { href: '/creator/my-jobs', icon: <Briefcase size={20} />, label: 'My Jobs' },
    { href: '/jobs/create', icon: <Pencil size={20} />, label: 'Create Job' },
    { href: '/creator/job-applications', icon: <Users size={20} />, label: 'Job Applications' },
    { href: '/messages', icon: <MessageSquare size={20} />, label: 'Messages' },
    { href: '/profile', icon: <User size={20} />, label: 'Profile' },
    { href: '/settings', icon: <Settings size={20} />, label: 'Settings' },
  ];

  return (
    <div className="flex h-screen w-64 flex-col bg-black text-white">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-white">Creative / Connect</h1>
      </div>
      <nav className="flex-1 space-y-2 px-4">
        {navItems.map((item) => {
          const isActive = pathname ? pathname.startsWith(item.href) : false;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-4 py-2.5 transition-all duration-200 ${isActive ? 'bg-purple-600 text-white' : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'}`}>
              {item.icon}
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default SideNav;
