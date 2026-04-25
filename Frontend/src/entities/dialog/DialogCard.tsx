import { usePerson } from '../person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';

export function DialogCard({ personId }: { personId: string }) {
	const person = usePerson(personId);

	if (!person) {
		return (
			<div className="flex items-center gap-2 ">
				<div className="h-10 w-10 animate-pulse rounded-full bg-gray-300 dark:bg-slate-600" />
				<div className="h-4 w-24 animate-pulse rounded bg-gray-300 dark:bg-slate-600" />
			</div>
		);
	}

	const avatar =
		person.image?.url ||
		`https://ui-avatars.com/api/?name=${encodeURIComponent(formatPersonName(person))}&background=E9EEF5&color=1D4ED8`;
	const fullName = formatPersonName(person);

	return (
		<div className="flex w-full items-center gap-2.5 px-2.5 py-1.5">
			<img
				src={avatar}
				alt={fullName}
				className="h-10 w-10 shrink-0 rounded-full object-cover"
			/>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">
					{fullName}
				</span>
				<span className="truncate text-xs text-gray-500 dark:text-slate-400">{'@example'}</span>
			</div>
		</div>
	);
}
