import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { pinMessageFx } from '../../../features/pin-message/model/pinMessageFx';
import { $chatInfo } from '../../../features/chat/model/chatInfo';

type MessageContextMenuProps = {
	messageId: string;
	onEdit: () => void;
	onDelete: () => void;
	onClose: () => void;
	isOpen: boolean;
	isMine: boolean;
};

export function MessageContextMenu({
	messageId,
	onEdit,
	onDelete,
	onClose,
	isOpen,
	isMine,
}: MessageContextMenuProps) {
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;
	const pinFx = useUnit(pinMessageFx);
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				onClose();
			}
		};
		document.addEventListener('mousedown', handleOutside);
		return () => document.removeEventListener('mousedown', handleOutside);
	}, [onClose]);

	const handlePin = () => {
		if (!chatId) return;
		pinFx({ chatId, messageId });
		onClose();
	};

	const handleEdit = () => {
		onEdit();
		onClose();
	};

	const handleDelete = () => {
		onDelete();
		onClose();
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					ref={menuRef}
					initial={{ opacity: 0, y: 8, scale: 0.95 }}
					animate={{ opacity: 1, y: 0, scale: 1 }}
					exit={{ opacity: 0, y: 8, scale: 0.95 }}
					transition={{ duration: 0.18 }}
					className="pointer-events-auto relative w-44 rounded-xl border border-gray-200 bg-white shadow-lg"
				>
					<div
						className="absolute top-full left-1/2 h-0 w-0 -translate-x-1/2
						 border-t-[6px] border-r-[6px] border-l-[6px]
						 border-t-white border-r-transparent border-l-transparent drop-shadow"
					/>
					
					<div className="flex flex-col py-1">
						<button
							onClick={handlePin}
							className="px-4 py-2 text-left text-sm hover:bg-gray-100"
						>
							Закрепить
						</button>

						{isMine && (
							<>
								<button
									onClick={handleEdit}
									className="px-4 py-2 text-left text-sm hover:bg-gray-100"
								>
									Редактировать
								</button>
								<button
									onClick={handleDelete}
									className="px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100"
								>
									Удалить
								</button>
							</>
						)}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
