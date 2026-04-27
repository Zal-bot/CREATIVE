"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Briefcase,
  MessageSquare,
  User,
  Settings,
  FileText,
  DollarSign,
  Bell
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ARIA_LABELS, TOUCH_TARGETS, COLOR_CONTRAST, generateId } from './accessibility';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadNotificationCount } from '@/hooks/useNotifications';

interface SidebarProps {
  userRole?: 'creator' | 'connector';
  currentView?: string;
  onViewChange?: (view: string) => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles?: ('creator' | 'connector')[];
  showBadge?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  userRole = 'connector',
  currentView = 'overview',
  onViewChange
}) => {
  const pathname = usePathname();
  const { user } = useAuth();
  const { unreadCount } = useUnreadNotificationCount(user?.id || '');
  
  const navId = React.useMemo(() => generateId('sidebar-nav'), []);

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: userRole === 'creator' ? 'My Jobs' : 'Find Jobs',
      href: '/jobs',
      icon: Briefcase,
    },
    {
      label: 'Messages',
      href: '/messages',
      icon: MessageSquare,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: Bell,
      showBadge: true,
    },
    {
      label: 'Profile',
      href: '/profile',
      icon: User,
    },
    {
      label: 'My Earnings',
      href: userRole === 'creator' ? '/creator/my-earnings' : '/connector/earnings',
      icon: DollarSign,
      roles: ['creator', 'connector'],
    },
    {
      label: 'Applications',
      href: '/connector/applications',
      icon: FileText,
      roles: ['connector'],
    },
    {
      label: 'Settings',
      href: '/settings',
      icon: Settings,
    },
  ];

  const filteredNavItems = navItems.filter(item =>
    !item.roles || item.roles.includes(userRole)
  );

  const isActive = (href: string) => {
    if (!pathname) return false;
    if (href === '/dashboard') {
      return pathname === '/dashboard' || pathname === '/';
    }
    return pathname.startsWith(href);
  };

  const handleNavClick = (href: string, e: React.MouseEvent) => {
    if (onViewChange && href === '/dashboard') {
      e.preventDefault();
      onViewChange('overview');
    }
  };

  return (
    <aside
      className="fixed left-0 top-0 h-full w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shadow-sm z-40 lg:w-64 md:w-56 sm:w-48"
      role="navigation"
      aria-label={ARIA_LABELS.MAIN_NAVIGATION}
    >
      {/* Logo/Brand Section */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <Link
          href="/dashboard"
          className="flex items-center space-x-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg p-1 -m-1"
          aria-label="Creative Marketplace - Go to dashboard"
        >
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm" aria-hidden="true">CM</span>
          </div>
          <span className={cn("text-xl font-bold", COLOR_CONTRAST.TEXT_PRIMARY)}>
            Creative Marketplace
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 px-4 py-6 space-y-2"
        id={navId}
        aria-label={ARIA_LABELS.DASHBOARD_NAVIGATION}
      >
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(item.href, e)}
              className={cn(
                "flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 relative",
                "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
                TOUCH_TARGETS.MINIMUM,
                active
                  ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-500"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white"
              )}
              aria-current={active ? 'page' : undefined}
              aria-describedby={active ? `${navId}-current` : undefined}
            >
              <Icon
                className={cn(
                  "h-5 w-5 flex-shrink-0",
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400"
                )}
                aria-hidden="true"
              />
              <span className="truncate flex-1">{item.label}</span>
              {item.showBadge && unreadCount > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-gray-800">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Role Badge */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div
          className={cn(
            "px-3 py-2 rounded-lg text-xs font-medium text-center",
            userRole === 'creator'
              ? "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300"
              : "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
          )}
          role="status"
          aria-label={`Current user role: ${userRole}`}
        >
          <span aria-hidden="true">
            {userRole === 'creator' ? '🎨 ' : '🔗 '}
          </span>
          {userRole === 'creator' ? 'Creator' : 'Connector'}
        </div>
      </div>

      {/* Screen reader only current page indicator */}
      <div id={`${navId}-current`} className="sr-only">
        Current page
      </div>
    </aside>
  );
};

export default Sidebar;