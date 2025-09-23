import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/baseQuery';


export function useSearchResults(query: string) {
	return useQuery({
		queryKey: ['search', query], 
		queryFn: async () => {
			if (!query) {
				return {
					data: { search: { user: [], group: [], channel: [] }, count: 0 },
				};
			}

			const res = await api.get('/search', { params: { query: query } });
			return res.data;
		},
		enabled: !!query,
		staleTime: 10_000, 
	});
}
