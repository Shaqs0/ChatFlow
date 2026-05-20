import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminListReports, adminPatchReport } from '@/modules/admin/api/adminReportsApi';
import type { UserReportItem, UserReportStatus } from '@/modules/admin/model/types';
import {
	ADMIN_REPORTS_PAGE_SIZE,
	filterUserReportsBySearch,
} from '@/modules/admin/entities/admin-report';
import { downloadUserReportsJson } from '@/modules/admin/features/admin-reports-export';
import { adminApiUrl } from '@/shared/config/env';

const statsKey = ['admin', 'reports', 'stats'] as const;

export function useAdminComplaintsPanel() {
	const queryClient = useQueryClient();
	const [search, setSearch] = useState('');
	const [apiStatus, setApiStatus] = useState<UserReportStatus | ''>('');
	const [offset, setOffset] = useState(0);
	const [review, setReview] = useState<UserReportItem | null>(null);
	const [outcomeReport, setOutcomeReport] = useState<UserReportItem | null>(null);

	const configOk = Boolean(adminApiUrl);

	const { data: totalMeta } = useQuery({
		queryKey: [...statsKey, 'total'],
		queryFn: () => adminListReports({ limit: 1, offset: 0 }),
		enabled: configOk,
		staleTime: 30_000,
	});
	const { data: openMeta } = useQuery({
		queryKey: [...statsKey, 'open'],
		queryFn: () => adminListReports({ limit: 1, offset: 0, status: 'Open' }),
		enabled: configOk,
		staleTime: 30_000,
	});
	const { data: progressMeta } = useQuery({
		queryKey: [...statsKey, 'inProgress'],
		queryFn: () => adminListReports({ limit: 1, offset: 0, status: 'InProgress' }),
		enabled: configOk,
		staleTime: 30_000,
	});
	const { data: closedMeta } = useQuery({
		queryKey: [...statsKey, 'closed'],
		queryFn: () => adminListReports({ limit: 1, offset: 0, status: 'Closed' }),
		enabled: configOk,
		staleTime: 30_000,
	});

	const listQuery = useQuery({
		queryKey: ['admin', 'reports', 'list', apiStatus, offset, ADMIN_REPORTS_PAGE_SIZE],
		queryFn: () =>
			adminListReports({ limit: ADMIN_REPORTS_PAGE_SIZE, offset, status: apiStatus || undefined }),
		enabled: configOk,
		staleTime: 15_000,
	});

	const filteredItems = useMemo(
		() => filterUserReportsBySearch(listQuery.data?.items ?? [], search),
		[listQuery.data?.items, search],
	);

	const totalAll = totalMeta?.total ?? 0;
	const openN = openMeta?.total ?? 0;
	const progN = progressMeta?.total ?? 0;
	const closedN = closedMeta?.total ?? 0;
	const awaiting = openN + progN;

	const invalidateAll = async () => {
		await queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
	};

	const exportJson = () => {
		downloadUserReportsJson(filteredItems);
	};

	const totalList = listQuery.data?.total ?? 0;
	const from = totalList === 0 ? 0 : offset + 1;
	const to = offset + (listQuery.data?.items.length ?? 0);

	const setApiStatusAndResetOffset = (value: UserReportStatus | '') => {
		setApiStatus(value);
		setOffset(0);
	};

	const saveReview = async (reportId: string, status: UserReportStatus, resolution: string) => {
		await adminPatchReport(reportId, { status, resolution: resolution || null });
		await invalidateAll();
	};

	return {
		configOk,
		search,
		setSearch,
		apiStatus,
		setApiStatusAndResetOffset,
		offset,
		setOffset,
		review,
		setReview,
		outcomeReport,
		setOutcomeReport,
		listQuery,
		filteredItems,
		totalAll,
		awaiting,
		closedN,
		exportJson,
		totalList,
		from,
		to,
		saveReview,
		pageSize: ADMIN_REPORTS_PAGE_SIZE,
	};
}

export type AdminComplaintsPanelViewModel = ReturnType<typeof useAdminComplaintsPanel>;
