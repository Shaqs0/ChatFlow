import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { TrashIcon } from '@/shared/ui/icons/ActionIcons';
import {
	deleteChatForMeRequested,
	deleteChatForAllRequested,
} from '../../../features/chat/model/deleteChatFx';

interface ChatContextMenuProps {
  chatId: string;
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
}

export function ChatContextMenu({ chatId, isOpen, onClose, position }: ChatContextMenuProps) {
	const { t } = useTranslation();
	const [showDeleteScopes, setShowDeleteScopes] = useState(false);
	const [showConfirmDelete, setShowConfirmDelete] = useState(false);
	const [deleteForAll, setDeleteForAll] = useState(false);

	const resetMenuState = () => {
		setShowDeleteScopes(false);
		setShowConfirmDelete(false);
		setDeleteForAll(false);
	};

	useEffect(() => {
		if (!isOpen) {
			resetMenuState();
		}
	}, [isOpen]);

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
		resetMenuState();
		onClose();
	};

	const cancelDelete = () => {
		setShowConfirmDelete(false);
		setDeleteForAll(false);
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
					className="fixed z-50 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-slate-600 dark:bg-slate-800"
					data-chat-context-menu="true"
					onClick={(event) => event.stopPropagation()}
					style={{
						top: position.y,
						left: position.x,
					}}
				>
					{!showConfirmDelete ? (
						<div className="py-1">
							<div
								onMouseEnter={() => setShowDeleteScopes(true)}
								onMouseLeave={() => setShowDeleteScopes(false)}
							>
								<button
									onClick={() => setShowDeleteScopes((prev) => !prev)}
									className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-700"
								>
									<TrashIcon className="h-4 w-4" />
									{t('chatMenu.delete')}
								</button>
								{showDeleteScopes && (
									<div className="border-t border-gray-100 py-1 dark:border-slate-600">
										<button
											onClick={handleDeleteForMe}
											className="flex w-full items-center gap-3 px-7 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-700"
										>
											{t('chatMenu.deleteForMe')}
										</button>
										<button
											onClick={handleDeleteForAll}
											className="flex w-full items-center gap-3 px-7 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
										>
											{t('chatMenu.deleteForAll')}
										</button>
									</div>
								)}
							</div>
						</div>
					) : showConfirmDelete ? (
						<div className="p-4">
							<p className="mb-3 text-sm text-gray-700 dark:text-slate-200">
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
					) : null}
				</motion.div>
			)}
		</AnimatePresence>,
		document.body
	);
}
