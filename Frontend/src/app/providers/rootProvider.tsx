import { QueryClientProvider } from '@tanstack/react-query';
import { WebSocketProvider } from '@/entities/providers/webSocketProvider';
import { PersonInfoPanel } from '@/features/viewPersonInfo/ui/personInfoPanel';
import { queryClient } from './queryClient';

export function RootProvider({ children }: { children: React.ReactNode }) {
	return (
		<QueryClientProvider client={queryClient}>
			<WebSocketProvider>
				{children}
				<PersonInfoPanel />
			</WebSocketProvider>
		</QueryClientProvider>
	);
}
