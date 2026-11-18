import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getSocketClient,
  type OccupancySocketEventPayload,
} from '../services/socket';

export interface OccupancyRealtimeSyncState {
  socketConnected: boolean;
  lastRealtimeNotice: string | null;
}

/**
 * Sincroniza atualizações de ocupação em tempo real via Socket.IO,
 * invalidando as queries afetadas e mantendo aviso temporário por 6s.
 */
export function useOccupancyRealtimeSync(): OccupancyRealtimeSyncState {
  const queryClient = useQueryClient();
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [lastRealtimeNotice, setLastRealtimeNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    const socket = getSocketClient();

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleOccupancyUpdated = (payload: OccupancySocketEventPayload) => {
      setLastRealtimeNotice(payload.reason);
      queryClient.invalidateQueries({ queryKey: ['occupancy'] });
      queryClient.invalidateQueries({ queryKey: ['agenda'] });
      queryClient.invalidateQueries({ queryKey: ['active-operations'] });
      queryClient.invalidateQueries({ queryKey: ['audit-history'] });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('occupancy:updated', handleOccupancyUpdated);

    if (socket.connected) {
      setSocketConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('occupancy:updated', handleOccupancyUpdated);
    };
  }, [queryClient]);

  useEffect(() => {
    if (!lastRealtimeNotice) return;
    const timer = setTimeout(() => setLastRealtimeNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [lastRealtimeNotice]);

  return { socketConnected, lastRealtimeNotice };
}
