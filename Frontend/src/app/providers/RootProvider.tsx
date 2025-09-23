import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './QueryClient';
import { AppRouterProvider } from './router';


export function RootProvider() {
	return (
		<QueryClientProvider client={queryClient}>
			<AppRouterProvider />
		</QueryClientProvider>
	);
}

