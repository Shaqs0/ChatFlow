import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { adminPatchSupportTicket } from '@/modules/admin/api/adminSupportTicketsApi';
import type { SupportTicketItem, SupportTicketStatus } from '@/modules/admin/model/supportTicketTypes';
import { Button } from '@/shared/ui/button/button';

const statuses: { value: SupportTicketStatus; label: string }[] = [
	{ value: 'Open', label: 'В очереди' },
	{ value: 'InProgress', label: 'В работе' },
	{ value: 'Closed', label: 'Закрыт' },
];

type Props = { row: SupportTicketItem; align?: 'start' | 'end' };

export function TicketStatusEditor({ row, align = 'end' }: Props) {
	const queryClient = useQueryClient();
	const [status, setStatus] = useState<SupportTicketStatus>(row.status);

	useEffect(() => {
		setStatus(row.status);
	}, [row.ticketId, row.status]);

	const mutation = useMutation({
		mutationFn: () => adminPatchSupportTicket(row.ticketId, { status }),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ['admin', 'support-tickets'] });
		},
		onError: () => {
			toast.error('Не удалось обновить статус тикета.');
		},
	});

	const dirty = status !== row.status;

	return (
		<div
			className={`flex min-w-0 max-w-full flex-wrap items-center gap-1.5 sm:gap-2 ${align === 'start' ? 'justify-start' : 'justify-end'}`}
		>
			<select
				value={status}
				onChange={(e) => setStatus(e.target.value as SupportTicketStatus)}
				className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/25"
			>
				{statuses.map((s) => (
					<option key={s.value} value={s.value}>
						{s.label}
					</option>
				))}
			</select>
			<Button
				type="button"
				variant="secondary"
				size="sm"
				disabled={!dirty || mutation.isPending}
				isLoading={mutation.isPending}
				onClick={() => mutation.mutate()}
			>
				Сохранить
			</Button>
		</div>
	);
}
