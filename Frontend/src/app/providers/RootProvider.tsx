import { QueryClientProvider } from '@tanstack/react-query';
import { WebSocketProvider } from '@/entities/providers/WebSocketProvider';
import { PersonInfoPanel } from '@/features/view-person-info/ui/PersonInfoPanel';
import { queryClient } from './QueryClient';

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
