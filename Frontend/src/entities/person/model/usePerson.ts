import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getPersonSummary } from '../api/personApi';
import { personQueryKeys } from '../api/personQueryKeys';

/**
 * Краткие данные пользователя: кэш, фоновое обновление, без effector.
 */
export function usePerson(personId: string | null) {
	const query = useQuery({
		queryKey: personId ? personQueryKeys.summary(personId) : (['persons', 'disabled', 'summary'] as const),
		queryFn: () => getPersonSummary(personId!),
		enabled: Boolean(personId),
		placeholderData: keepPreviousData,
	});
	return personId ? query.data : undefined;
}
