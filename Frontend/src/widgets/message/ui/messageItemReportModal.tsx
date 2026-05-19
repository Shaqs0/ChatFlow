import { UserReportModal } from '@/features/reportUser/ui/userReportModal';

type Props = {
	open: boolean;
	onClose: () => void;
	targetPersonId: string;
	chatId: string;
	messageId: string;
};

export function MessageItemReportModal({ open, onClose, targetPersonId, chatId, messageId }: Props) {
	if (!open) return null;

	return (
		<UserReportModal
			open={open}
			onClose={onClose}
			targetPersonId={targetPersonId}
			chatId={chatId}
			messageId={messageId}
			fromMessage
		/>
	);
}
