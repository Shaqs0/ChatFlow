import { useQuery } from '@tanstack/react-query';
import { getPersonSummary } from '../api/personApi';
import { personQueryKeys } from '../api/personQueryKeys';
import { formatPersonName } from '@/shared/lib/formatPersonName';

export function usePersonLabel(personId: string | null | undefined) {
	const id = personId?.trim() || null;
	const query = useQuery({
		queryKey: id ? personQueryKeys.summary(id) : (['persons', 'disabled', 'label'] as const),
		queryFn: () => getPersonSummary(id!),
		enabled: Boolean(id),
		staleTime: 60_000,
	});

	const label = query.data ? formatPersonName(query.data, '').trim() : '';
	return {
		label: label || null,
		isPending: Boolean(id) && query.isPending,
	};
}
