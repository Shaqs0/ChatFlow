import { useWebSocket } from '@/shared/lib/useWebSocket';

interface WebSocketProviderProps {
  children: React.ReactNode;
}

/**
 * Провайдер для WebSocket соединения
 * Автоматически управляет подключением/отключением
 */
export function WebSocketProvider({ children }: WebSocketProviderProps) {
	useWebSocket();

	return <>{children}</>;
}
