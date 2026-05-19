import { createPortal } from 'react-dom';
import type { useMessageItemViewModel } from '../model/useMessageItemViewModel';
import { MessageContextMenu } from './messageContextMenu';
import { MessageItemReportModal } from './messageItemReportModal';

type ViewModel = ReturnType<typeof useMessageItemViewModel>;

type Props = Pick<ViewModel, 'chatId' | 'messageId' | 'senderId' | 'isMine' | 'handlers'>;

export function MessageItemOverlays({ chatId, messageId, senderId, isMine, handlers }: Props) {
	const {
		messageRef,
		menuVisible,
		menuPos,
		reportOpen,
		setReportOpen,
		closeMenu,
		showForward,
		handleEdit,
		handleDelete,
		handleReply,
		handleForward,
		handleReport,
		handleCopy,
	} = handlers;

	const menuPortal =
		menuVisible && menuPos
			? createPortal(
					<MessageContextMenu
						chatId={chatId}
						messageId={messageId}
						onEdit={handleEdit}
						onDelete={handleDelete}
						onReply={handleReply}
						onForward={handleForward}
						onCopy={handleCopy}
						onReport={!isMine ? handleReport : undefined}
						showForward={showForward}
						onClose={closeMenu}
						isOpen
						isMine={isMine}
						anchorPosition={menuPos}
						containerRef={messageRef}
					/>,
					document.body,
				)
			: null;

	const reportModal = !isMine ? (
		<MessageItemReportModal
			open={reportOpen}
			onClose={() => setReportOpen(false)}
			targetPersonId={senderId}
			chatId={chatId}
			messageId={messageId}
		/>
	) : null;

	return (
		<>
			{menuPortal}
			{reportModal}
		</>
	);
}
