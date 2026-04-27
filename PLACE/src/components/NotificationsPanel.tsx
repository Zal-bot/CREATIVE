import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';

const NotificationsPanel = () => {
  const { user } = useAuth();
  const { 
    notifications, 
    isLoading, 
    markAsRead, 
    markAllAsRead 
  } = useNotifications({ userId: user?.id || '' });

  if (isLoading) {
    return (
      <div className="w-96 rounded-lg bg-neutral-900 p-6 flex justify-center items-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="w-96 rounded-lg bg-neutral-900 p-6 shadow-2xl border border-neutral-800">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Notifications</h2>
        {notifications.length > 0 && (
          <button 
            onClick={() => markAllAsRead()}
            className="text-xs text-neutral-400 hover:text-white transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {notifications.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-neutral-500 text-sm">No notifications yet</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div 
              key={notification.id} 
              className={`flex items-start gap-3 p-2 rounded-lg transition-colors cursor-pointer hover:bg-neutral-800/50 ${!notification.read_at ? 'bg-neutral-800/20' : ''}`}
              onClick={() => !notification.read_at && markAsRead(notification.id)}
            >
              <div className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${!notification.read_at ? 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'bg-transparent'}`}></div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${!notification.read_at ? 'text-white' : 'text-neutral-400'}`}>
                  {notification.title}
                </p>
                <p className="text-xs text-neutral-300 mt-0.5 line-clamp-2">
                  {notification.message}
                </p>
                <p className="text-[10px] text-neutral-500 mt-1 uppercase tracking-wider">
                  {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-6 text-center pt-4 border-t border-neutral-800">
        <button className="text-sm font-medium text-purple-400 hover:text-purple-300 transition-colors">
          View all notifications
        </button>
      </div>
    </div>
  );
};

export default NotificationsPanel;
