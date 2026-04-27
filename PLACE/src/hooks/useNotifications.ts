"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

interface NotificationPreference {
  notification_type: string;
  email_enabled: boolean;
  in_app_enabled: boolean;
  push_enabled: boolean;
}

interface UseNotificationsOptions {
  userId: string;
  autoRefresh?: boolean;
  limit?: number;
}

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  preferences: NotificationPreference[];
  isLoading: boolean;
  error: string | null;
  markAsRead: (notificationId: string) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;
  updatePreference: (type: string, settings: Partial<NotificationPreference>) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export function useNotifications({
  userId,
  autoRefresh = true,
  limit = 50
}: UseNotificationsOptions): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();

  /**
   * Fetch notifications
   */
  const fetchNotifications = useCallback(async () => {
    if (!userId) return;

    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      setNotifications(data || []);
      
      // Count unread notifications
      const unread = data?.filter(n => !n.read_at).length || 0;
      setUnreadCount(unread);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch notifications';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [userId, limit, supabase]);

  /**
   * Fetch notification preferences
   */
  const fetchPreferences = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error: fetchError } = await supabase
        .rpc('get_user_notification_preferences', { p_user_id: userId });

      if (fetchError) throw fetchError;

      setPreferences(data || []);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    }
  }, [userId, supabase]);

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback(async (notificationId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .rpc('mark_notification_read', { notification_id: notificationId });

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, read_at: new Date().toISOString() }
            : n
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
      return true;
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
      return false;
    }
  }, [supabase]);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async (): Promise<boolean> => {
    try {
      const { error } = await supabase
        .rpc('mark_all_notifications_read', { p_user_id: userId });

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      );
      
      setUnreadCount(0);
      return true;
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
      return false;
    }
  }, [userId, supabase]);

  /**
   * Update notification preference
   */
  const updatePreference = useCallback(async (
    type: string, 
    settings: Partial<NotificationPreference>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .rpc('update_notification_preference', {
          p_user_id: userId,
          p_notification_type: type,
          p_email_enabled: settings.email_enabled,
          p_in_app_enabled: settings.in_app_enabled,
          p_push_enabled: settings.push_enabled
        });

      if (error) throw error;

      // Update local state
      setPreferences(prev => {
        const existing = prev.find(p => p.notification_type === type);
        if (existing) {
          return prev.map(p => 
            p.notification_type === type 
              ? { ...p, ...settings }
              : p
          );
        } else {
          return [...prev, {
            notification_type: type,
            email_enabled: settings.email_enabled ?? true,
            in_app_enabled: settings.in_app_enabled ?? true,
            push_enabled: settings.push_enabled ?? false
          }];
        }
      });

      return true;
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
      return false;
    }
  }, [userId, supabase]);

  /**
   * Refresh all data
   */
  const refresh = useCallback(async () => {
    await Promise.all([
      fetchNotifications(),
      fetchPreferences()
    ]);
  }, [fetchNotifications, fetchPreferences]);

  /**
   * Initialize data on mount
   */
  useEffect(() => {
    if (userId) {
      refresh();
    }
  }, [userId, refresh]);

  /**
   * Set up real-time subscription for notifications
   */
  useEffect(() => {
    if (!userId || !autoRefresh) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const newNotification = payload.new as Notification;
          setNotifications(prev => [newNotification, ...prev.slice(0, limit - 1)]);
          setUnreadCount(prev => prev + 1);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const updatedNotification = payload.new as Notification;
          setNotifications(prev => 
            prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          );
          
          // Update unread count if read status changed
          if (updatedNotification.read_at) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, autoRefresh, limit, supabase]);

  return {
    notifications,
    unreadCount,
    preferences,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    updatePreference,
    refresh
  };
}

// Hook for getting unread count only (lightweight)
export function useUnreadNotificationCount(userId: string) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const supabase = createClientComponentClient();

  const fetchUnreadCount = useCallback(async () => {
    if (!userId) return;

    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_unread_notification_count', { p_user_id: userId });

      if (error) throw error;

      setUnreadCount(data || 0);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    } finally {
      setIsLoading(false);
    }
  }, [userId, supabase]);

  useEffect(() => {
    fetchUnreadCount();

    // Set up real-time subscription for count updates
    const channel = supabase
      .channel(`unread-count-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        () => {
          setUnreadCount(prev => prev + 1);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const updated = payload.new as Notification;
          const old = payload.old as Notification;
          
          // If notification was marked as read
          if (!old.read_at && updated.read_at) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
          // If notification was marked as unread
          else if (old.read_at && !updated.read_at) {
            setUnreadCount(prev => prev + 1);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, supabase, fetchUnreadCount]);

  return {
    unreadCount,
    isLoading,
    refresh: fetchUnreadCount
  };
}