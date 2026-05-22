/** Строка вида `@5146-8355` для UI приватности (тег или personId). */
export function privacyAtHandle(tag: string | undefined | null, personId: string): string {
	const fromTag = tag?.trim().replace(/^@/, '');
	if (fromTag) return `@${fromTag}`;
	const id = personId.trim();
	return id ? `@${id}` : '';
}
