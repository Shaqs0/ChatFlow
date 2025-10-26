import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { deleteChatForMeRequested, deleteChatForAllRequested } from '../../../features/chat/model/deleteChatFx';

interface ChatContextMenuProps {
  chatId: string;
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
}

export function ChatContextMenu({ chatId, isOpen, onClose, position }: ChatContextMenuProps) {
	const [showConfirmDelete, setShowConfirmDelete] = useState(false);
	const [deleteForAll, setDeleteForAll] = useState(false);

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
					{!showConfirmDelete ? (
						<div className="py-1">
							<button
								onClick={handleDeleteForMe}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="h-4 w-4"
								>
									<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
								</svg>
                Удалить для себя
							</button>
							<button
								onClick={handleDeleteForAll}
								className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="h-4 w-4"
								>
									<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
								</svg>
                Удалить для всех
							</button>
						</div>
					) : (
						<div className="p-4">
							<p className="mb-3 text-sm text-gray-700">
								{deleteForAll 
									? 'Удалить чат для всех участников? Это действие нельзя отменить.'
									: 'Удалить чат только для себя?'
								}
							</p>
							<div className="flex gap-2">
								<button
									onClick={confirmDelete}
									className={`rounded px-3 py-1 text-sm text-white ${
										deleteForAll ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-500 hover:bg-gray-600'
									}`}
								>
                  Удалить
								</button>
								<button
									onClick={cancelDelete}
									className="rounded bg-gray-200 px-3 py-1 text-sm text-gray-700 hover:bg-gray-300"
								>
                  Отмена
								</button>
							</div>
						</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>,
		document.body
	);
}
