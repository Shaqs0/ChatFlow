import { QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { WebSocketProvider } from '@/entities/providers/webSocketProvider';
import { PersonInfoPanel } from '@/features/viewPersonInfo/ui/personInfoPanel';
import { queryClient } from '@/shared/api/queryClient';
import {
	chatListQueryPersister,
	QUERY_CACHE_BUSTER,
	shouldPersistChatSidebarQuery,
} from '@/shared/lib/persistedQuery';

export function RootProvider({ children }: { children: React.ReactNode }) {
	const inner = (
		<WebSocketProvider>
			{children}
			<PersonInfoPanel />
		</WebSocketProvider>
	);

	if (!chatListQueryPersister) {
		return <QueryClientProvider client={queryClient}>{inner}</QueryClientProvider>;
	}

	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={{
				persister: chatListQueryPersister,
				maxAge: 1000 * 60 * 60 * 24 * 7,
				buster: QUERY_CACHE_BUSTER,
				dehydrateOptions: {
					shouldDehydrateQuery: shouldPersistChatSidebarQuery,
				},
			}}
		>
			{inner}
		</PersistQueryClientProvider>
	);
}
