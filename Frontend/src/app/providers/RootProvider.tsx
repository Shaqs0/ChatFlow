import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/app/providers/QueryClient';
import { AppRouterProvider } from '@/app/providers/router';
import { WebSocketProvider } from '@/shared/providers/WebSocketProvider';

export function RootProvider() {
	return (
		<QueryClientProvider client={queryClient}>
			<WebSocketProvider>
				<AppRouterProvider />
			</WebSocketProvider>
		</QueryClientProvider>
	);
}

