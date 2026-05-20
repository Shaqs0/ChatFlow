import { AdminChrome } from '@/modules/admin/ui/layout/adminChrome';
import { AdminReportOutcomeModal } from '@/modules/admin/ui/adminReportOutcomeModal';
import { AdminReportReviewModal } from '@/modules/admin/ui/adminReportReviewModal';
import { useAdminComplaintsPanel } from '@/modules/admin/widgets/admin-complaints-panel/model/useAdminComplaintsPanel';
import { AdminComplaintsPanel } from '@/modules/admin/widgets/admin-complaints-panel/ui/adminComplaintsPanel';
import { ComplaintsToolbar } from '@/modules/admin/widgets/admin-complaints-panel/ui/ComplaintsToolbar';

export function AdminComplaintsPage() {
	const vm = useAdminComplaintsPanel();

	return (
		<>
			<AdminChrome
				title="Панель жалоб"
				headerRight={<ComplaintsToolbar search={vm.search} onSearchChange={vm.setSearch} />}
			>
				<AdminComplaintsPanel {...vm} />
			</AdminChrome>

			<AdminReportReviewModal
				open={vm.review != null}
				report={vm.review}
				onClose={() => vm.setReview(null)}
				onSave={async (reportId, status, resolution) => {
					await vm.saveReview(reportId, status, resolution);
				}}
			/>

			<AdminReportOutcomeModal
				open={vm.outcomeReport != null}
				report={vm.outcomeReport}
				onClose={() => vm.setOutcomeReport(null)}
			/>
		</>
	);
}
