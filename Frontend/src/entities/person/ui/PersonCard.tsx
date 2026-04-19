import { usePerson } from '../model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';

export function PersonCard({ personId }: { personId: string }) {
	const person = usePerson(personId);

	if (!person) {
		return (
			<div className="flex items-center gap-2">
				<div className="h-10 w-10 animate-pulse rounded-full bg-gray-300" />
				<div className="h-4 w-24 animate-pulse rounded bg-gray-300" />
			</div>
		);
	}
	const fullName = formatPersonName(person);

	return (
		<div className="flex items-center gap-2">
			<img
				src={person.image?.url || '/default-avatar.png'}
				alt={fullName}
				className="h-10 w-10 rounded-full object-cover"
			/>
			<div>
				<div className="font-medium">
					{fullName}
				</div>
			</div>
		</div>
	);
}
