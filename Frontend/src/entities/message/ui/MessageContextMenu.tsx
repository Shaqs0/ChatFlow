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
					transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
					className="pointer-events-auto relative min-w-[160px] rounded-lg bg-[white] shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-sm"
				>
					<div
						className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[white]"
					/>
					
					<div className="flex flex-col py-1.5">
						<button
							onClick={handlePin}
							className="flex items-center gap-3 px-4 py-2.5 text-left text-sm text-black transition-colors hover:bg-white/10 active:bg-white/15"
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
								<rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
								<path d="M7 11V7a5 5 0 0 1 10 0v4" />
							</svg>
							<span>Закрепить</span>
						</button>

						{isMine && (
							<>
								<button
									onClick={handleEdit}
									className="flex items-center gap-3 px-4 py-2.5 text-left text-sm tex transition-colors hover:bg-white/10 active:bg-white/15"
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
										<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
										<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
									</svg>
									<span>Редактировать</span>
								</button>
								<div className="h-px bg-white/10" />
								<button
									onClick={handleDelete}
									className="flex items-center gap-3 px-4 py-2.5 text-left text-sm text-[#ff6b6b] transition-colors hover:bg-white/10 active:bg-white/15"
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
										<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14zM10 11v6M14 11v6" />
									</svg>
									<span>Удалить</span>
								</button>
							</>
						)}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
