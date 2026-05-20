import { useQuery } from '@tanstack/react-query';
import { adminGetUser } from '@/modules/admin/api/adminUsersApi';

export function AdminPersonCell({ personId }: { personId: string }) {
	const q = useQuery({
		queryKey: ['admin', 'person-label', personId],
		queryFn: async () => {
			const u = await adminGetUser(personId);
			const n = [u.name, u.surname].filter(Boolean).join(' ').trim();
			return n || (u.tag ? `@${u.tag}` : '') || personId.slice(0, 10);
		},
		staleTime: 5 * 60_000,
	});

	if (q.isPending) return <span className="text-slate-400">…</span>;
	if (q.isError)
		return (
			<span className="text-slate-500" title={personId}>
				{personId.slice(0, 8)}…
			</span>
		);
	return <span title={personId}>{q.data}</span>;
}
