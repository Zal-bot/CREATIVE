import { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase-client';
import { Connection, ConnectionStatus } from '@/types/database';

interface UseConnectionsProps {
  userId: string;
  role: 'creator' | 'connector';
}

interface ConnectionError {
  message: string;
}

export const useConnections = ({ userId, role }: UseConnectionsProps) => {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ConnectionError | null>(null);

  useEffect(() => {
    fetchConnections();
  }, [userId, role]);

  const fetchConnections = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('connections')
        .select(`
          *,
          creator:profiles!creator_id(username, full_name, avatar_url),
          connector:profiles!connector_id(username, full_name, avatar_url)
        `)
        .or(`creator_id.eq.${userId},connector_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConnections(data || []);
    } catch (err) {
      setError({ message: 'Failed to fetch connections' });
    } finally {
      setLoading(false);
    }
  };

  const createConnection = async (creatorId: string, message?: string) => {
    try {
      if (role !== 'connector') {
        throw new Error('Only connectors can initiate connections');
      }

      const { data, error } = await supabase
        .from('connections')
        .insert({
          connector_id: userId,
          creator_id: creatorId,
          message,
        })
        .select()
        .single();

      if (error) throw error;
      setConnections(prev => [data, ...prev]);
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err as Error };
    }
  };

  const updateConnection = async (
    connectionId: string,
    status: ConnectionStatus,
    message?: string
  ) => {
    try {
      const connection = connections.find(c => c.id === connectionId);
      if (!connection) throw new Error('Connection not found');

      if (status === 'accepted' && connection.creator_id !== userId) {
        throw new Error('Only creators can accept connections');
      }

      const { data, error } = await supabase
        .from('connections')
        .update({
          status,
          message,
          updated_at: new Date().toISOString(),
        })
        .eq('id', connectionId)
        .select()
        .single();

      if (error) throw error;
      setConnections(prev =>
        prev.map(c => (c.id === connectionId ? data : c))
      );
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err as Error };
    }
  };

  return {
    connections,
    loading,
    error,
    createConnection,
    updateConnection,
    refreshConnections: fetchConnections,
  };
}; 