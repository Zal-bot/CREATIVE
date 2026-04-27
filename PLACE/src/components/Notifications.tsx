'use client';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { X, Bell } from 'lucide-react';

const Notifications = () => {
  const { user } = useAuth();
  const { notifications } = useNotifications({ 
    userId: user?.id || '',
    limit: 5 // Keep toast buffer small
  });
  
  const [visibleToasts, setVisibleToasts] = useState<string[]>([]);

  // When a new notification arrives that is unread and not already being toasted
  useEffect(() => {
    const unread = notifications.filter(n => !n.read_at);
    if (unread.length > 0) {
      const latestId = unread[0].id;
      if (!visibleToasts.includes(latestId)) {
        setVisibleToasts(prev => [latestId, ...prev].slice(0, 3));
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
          setVisibleToasts(prev => prev.filter(id => id !== latestId));
        }, 5000);
      }
    }
  }, [notifications, visibleToasts]);

  const dismissToast = (id: string) => {
    setVisibleToasts(prev => prev.filter(toastId => toastId !== id));
  };

  if (visibleToasts.length === 0) return null;

  return (
    <div className="fixed top-6 right-6 z-[60] flex flex-col gap-3 pointer-events-none">
      {visibleToasts.map((id) => {
        const n = notifications.find(notif => notif.id === id);
        if (!n) return null;

        return (
          <div 
            key={id} 
            className="pointer-events-auto bg-neutral-900 border border-purple-500/30 shadow-[0_8px_32px_rgba(0,0,0,0.4)] rounded-xl p-4 w-80 animate-in slide-in-from-right fade-in duration-300"
          >
            <div className="flex items-start gap-3">
              <div className="bg-purple-500/10 p-2 rounded-lg">
                <Bell className="w-5 h-5 text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <h3 className="text-sm font-semibold text-white truncate pr-4">
                    {n.title}
                  </h3>
                  <button 
                    onClick={() => dismissToast(id)}
                    className="text-neutral-500 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-neutral-300 mt-1 line-clamp-2 leading-relaxed">
                  {n.message}
                </p>
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <div className="h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500/50 animate-progress" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Notifications;