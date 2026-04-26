import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { $auth } from '@/features/auth/model/auth';
import { $ws, connectWs, disconnectWs } from './ws';

interface UseWebSocketReturn {
	isConnected: boolean;
	connect: () => void;
	disconnect: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
	const auth = useUnit($auth);
	const ws = useUnit($ws);
	const connect = useUnit(connectWs);
	const disconnect = useUnit(disconnectWs);

	const isConnected = ws?.readyState === WebSocket.OPEN;

	useEffect(() => {
		if (!auth?.personId) {
			disconnect();
			return;
		}

		connect();

		return () => {
			disconnect();
		};
	}, [auth?.personId, connect, disconnect]);

	return {
		isConnected: !!isConnected,
		connect,
		disconnect,
	};
}
