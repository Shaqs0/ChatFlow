export const presenceQueryKeys = {
	all: ['presence'] as const,
	me: () => [...presenceQueryKeys.all, 'me'] as const,
	byPerson: (personId: string) => [...presenceQueryKeys.all, 'person', personId] as const,
};
