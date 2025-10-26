import { usePerson } from '../person/model/usePerson';

export function DialogCard({ personId }: { personId: string }) {
	const person = usePerson(personId);

	if (!person) {
		return (
			<div className="flex items-center gap-2">
				<div className="h-10 w-10 animate-pulse rounded-full bg-gray-300" />
				<div className="h-4 w-24 animate-pulse rounded bg-gray-300" />
			</div>
		);
	}

	const avatar =
    person.image?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(`${person.name} ${person.surname}`
    )}&background=E9EEF5&color=1D4ED8`;

	return (
		<div className="flex w-ful items-center gap-2 rounded-lg bg-[white] p-2 transition hover:bg-[color-hover-blue]">
			<img
				src={avatar}
				alt={`${person.name} ${person.surname}`}
				className="h-10 w-10 rounded-full object-cover"
			/>
			<div className='ml-1 flex flex-col'>
				<span className="font-medium text-gray-900">
					{person.name} {person.surname}
				</span>
				<span>{'@example'}</span>
			</div>
		</div>
	);
}
