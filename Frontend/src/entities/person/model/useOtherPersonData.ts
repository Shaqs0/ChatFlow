import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getPersonImages, getPersonProfile } from '../api/personApi';
import { personQueryKeys } from '../api/personQueryKeys';

/**
 * Полный профиль и альбом для панели «о пользователе».
 */
export function useOtherPersonData(personId: string | null) {
	const fullQuery = useQuery({
		queryKey: personId ? personQueryKeys.full(personId) : (['persons', 'disabled', 'full'] as const),
		queryFn: () => getPersonProfile(personId!),
		enabled: Boolean(personId),
		placeholderData: keepPreviousData,
	});

	const imagesQuery = useQuery({
		queryKey: personId ? personQueryKeys.images(personId) : (['persons', 'disabled', 'images'] as const),
		queryFn: () => getPersonImages(personId!),
		enabled: Boolean(personId),
		placeholderData: keepPreviousData,
	});

	return { fullQuery, imagesQuery };
}
