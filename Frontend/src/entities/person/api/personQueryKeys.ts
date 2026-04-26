/** Ключи React Query для GET /v1/profiles/... (чужие и общие) */
export const personQueryKeys = {
	all: ['persons'] as const,
	byPersonId: (personId: string) => [...personQueryKeys.all, personId] as const,
	summary: (personId: string) => [...personQueryKeys.byPersonId(personId), 'summary'] as const,
	full: (personId: string) => [...personQueryKeys.byPersonId(personId), 'full'] as const,
	images: (personId: string) => [...personQueryKeys.byPersonId(personId), 'images'] as const,
} as const;
