import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { connectWs, disconnectWs, $ws } from '../../shared/lib/ws';

interface UseWebSocketReturn {
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
	const ws = useUnit($ws);
	const connect = useUnit(connectWs);
	const disconnect = useUnit(disconnectWs);

	const isConnected = ws?.readyState === WebSocket.OPEN;

	useEffect(() => {
		connect();

		return () => {
			disconnect();
		};
	}, [connect, disconnect]);

	return {
		isConnected: !!isConnected,
		connect,
		disconnect,
	};
}
