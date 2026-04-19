import { useWebSocket } from '../lib/useWebSocket';

interface WebSocketProviderProps {
	children: React.ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
	useWebSocket();

	return <>{children}</>;
}
