import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminListSupportTickets } from '@/modules/admin/api/adminSupportTicketsApi';
import type { SupportTicketStatus } from '@/modules/admin/model/supportTicketTypes';
import { adminApiUrl } from '@/shared/config/env';

const PAGE_SIZE = 25;

export function useAdminTicketsPanel() {
	const configOk = Boolean(adminApiUrl);
	const [apiStatus, setApiStatus] = useState<SupportTicketStatus | ''>('');
	const [offset, setOffset] = useState(0);

	const listQuery = useQuery({
		queryKey: ['admin', 'support-tickets', 'list', apiStatus, offset, PAGE_SIZE],
		queryFn: () =>
			adminListSupportTickets({
				limit: PAGE_SIZE,
				offset,
				status: apiStatus || undefined,
			}),
		enabled: configOk,
		staleTime: 15_000,
	});

	const rows = listQuery.data?.items ?? [];
	const total = listQuery.data?.total ?? 0;
	const from = total === 0 ? 0 : offset + 1;
	const to = offset + rows.length;

	const setApiStatusAndReset = (v: SupportTicketStatus | '') => {
		setApiStatus(v);
		setOffset(0);
	};

	return {
		configOk,
		apiStatus,
		setApiStatusAndReset,
		offset,
		setOffset,
		listQuery,
		rows,
		total,
		from,
		to,
		pageSize: PAGE_SIZE,
	};
}

export type AdminTicketsPanelViewModel = ReturnType<typeof useAdminTicketsPanel>;
