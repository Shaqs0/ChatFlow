import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { TrashIcon } from '@/shared/ui/icons/ActionIcons';
import {
	deleteChatForMeRequested,
	deleteChatForAllRequested,
	clearChatHistoryRequested,
	clearChatHistoryForAllRequested,
} from '../../../features/chat/model/deleteChatFx';

interface ChatContextMenuProps {
  chatId: string;
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
}

export function ChatContextMenu({ chatId, isOpen, onClose, position }: ChatContextMenuProps) {
	const { t } = useTranslation();
	const [showConfirmDelete, setShowConfirmDelete] = useState(false);
	const [deleteForAll, setDeleteForAll] = useState(false);
	const [showConfirmClear, setShowConfirmClear] = useState(false);
	const [clearForAll, setClearForAll] = useState(false);

	const handleDeleteForMe = () => {
		setDeleteForAll(false);
		setShowConfirmDelete(true);
	};

	const handleDeleteForAll = () => {
		setDeleteForAll(true);
		setShowConfirmDelete(true);
	};

	const confirmDelete = () => {
		if (deleteForAll) {
			deleteChatForAllRequested({ chatId });
		} else {
			deleteChatForMeRequested({ chatId });
		}
		setShowConfirmDelete(false);
		onClose();
	};

	const cancelDelete = () => {
		setShowConfirmDelete(false);
		setDeleteForAll(false);
	};

	const handleClearForMe = () => {
		setClearForAll(false);
		setShowConfirmClear(true);
	};

	const handleClearForAll = () => {
		setClearForAll(true);
		setShowConfirmClear(true);
	};

	const confirmClear = () => {
		if (clearForAll) {
			clearChatHistoryForAllRequested({ chatId });
		} else {
			clearChatHistoryRequested({ chatId });
		}
		setShowConfirmClear(false);
		onClose();
	};

	const cancelClear = () => {
		setShowConfirmClear(false);
		setClearForAll(false);
	};

	if (!isOpen) return null;

	return createPortal(
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ opacity: 0, scale: 0.95 }}
					animate={{ opacity: 1, scale: 1 }}
					exit={{ opacity: 0, scale: 0.95 }}
					transition={{ duration: 0.15 }}
					className="fixed z-50 rounded-lg border border-gray-200 bg-white shadow-lg"
					style={{
						top: position.y,
						left: position.x,
					}}
				>
					{!showConfirmDelete && !showConfirmClear ? (
						<div className="py-1">
							<button
								onClick={handleClearForMe}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
							>
								{t('chatMenu.clearForMe')}
							</button>
							<button
								onClick={handleClearForAll}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
							>
								{t('chatMenu.clearForAll')}
							</button>
							<button
								onClick={handleDeleteForMe}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
							>
								<TrashIcon className="h-4 w-4" />
								{t('chatMenu.deleteForMe')}
							</button>
							<button
								onClick={handleDeleteForAll}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
							>
								<TrashIcon className="h-4 w-4" />
								{t('chatMenu.deleteForAll')}
							</button>
						</div>
					) : showConfirmDelete ? (
						<div className="p-4">
							<p className="mb-3 text-sm text-gray-700">
								{deleteForAll
									? t('chatMenu.confirmDeleteForAll')
									: t('chatMenu.confirmDeleteForMe')
								}
							</p>
							<div className="flex gap-2">
								<Button
									onClick={confirmDelete}
									size="sm"
									variant={deleteForAll ? 'danger' : 'secondary'}
								>
									{t('chatMenu.delete')}
								</Button>
								<Button
									onClick={cancelDelete}
									size="sm"
									variant="secondary"
								>
									{t('common.cancel')}
								</Button>
							</div>
						</div>
					) : (
						<div className="p-4">
							<p className="mb-3 text-sm text-gray-700">
								{clearForAll
									? t('chatMenu.confirmClearForAll')
									: t('chatMenu.confirmClearForMe')}
							</p>
							<div className="flex gap-2">
								<Button
									onClick={confirmClear}
									size="sm"
									variant={clearForAll ? 'danger' : 'secondary'}
								>
									{t('chatMenu.clear')}
								</Button>
								<Button
									onClick={cancelClear}
									size="sm"
									variant="secondary"
								>
									{t('common.cancel')}
								</Button>
							</div>
						</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>,
		document.body
	);
}
