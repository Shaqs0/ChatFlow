type NameLike = {
	name?: string | null;
	surname?: string | null;
};

export function formatPersonName(person?: NameLike | null, fallback = ''): string {
	if (!person) return fallback;

	const name = (person.name ?? '').trim();
	const surname = (person.surname ?? '').trim();
	const full = `${name} ${surname}`.trim();

	return full || fallback;
}

