export const privacyQueryKeys = {
	all: ['privacy'] as const,
	settings: () => [...privacyQueryKeys.all, 'me'] as const,
	dmStatus: (personId: string) => [...privacyQueryKeys.all, 'dm-status', personId] as const,
};
