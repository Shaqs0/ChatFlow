import { useEffect, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { $session } from '@/features/auth/model/auth';
import { startEditing } from '@/features/edit-message/model/editing';
import { deleteMessageFx } from '@/features/delete-message/model/deleteMessageFx';
import { $chatInfo } from '@/features/chat/model/chatInfo';
import { MessageContextMenu } from '@/entities/message/ui/MessageContextMenu';
import type { Message } from '@/entities/message/types/message.types';

type Props = Message & { chatId: string };

export function MessageItem({
	messageId,
	text,
	created,
	updated,
	pending,
	error,
	senderId,
	messageType,
}: Props) {
	const session = useUnit($session);
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;

	const personId = session?.personId;
	const isMine = pending || personId === senderId;

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const messageRef = useRef<HTMLDivElement>(null);

	const formatTime = (dateStr: string) => {
		const date = new Date(dateStr);
		return `${date.getHours().toString().padStart(2, '0')}:${date
			.getMinutes()
			.toString()
			.padStart(2, '0')}`;
	};

	// 👇 Клик по блоку сообщения
	const handleClick = (e: React.MouseEvent) => {
		if (!messageRef.current) return;

		const rect = messageRef.current.getBoundingClientRect();

		setMenuPos({
			x: rect.left + rect.width / 2 - 88, // центр по горизонтали (половина ширины меню)
			y: rect.top - 70, // над сообщением
		});
		setMenuVisible(true);
	};

	const handleEdit = () => start({ chatId, messageId, text });
	const handleDelete = () => delFx({ chatId, messageId });

	useEffect(() => {
		const handleOutside = (e: MouseEvent) => {
			if (!messageRef.current?.contains(e.target as Node)) {
				setMenuVisible(false);
			}
		};
		if (menuVisible) document.addEventListener('mousedown', handleOutside);
		return () => document.removeEventListener('mousedown', handleOutside);
	}, [menuVisible]);

	return (
		<>
			<div
				ref={messageRef}
				onClick={handleClick}
				className={`mb-1 flex max-w-[70%] cursor-pointer flex-col px-3 py-2 text-sm transition-all
          ${isMine
			? 'ml-auto rounded-l-lg rounded-tr-lg bg-blue-500 text-white'
			: 'mr-auto rounded-tl-lg rounded-r-lg bg-gray-200 text-gray-900'}
          ${pending ? 'italic opacity-70' : ''} 
          ${error ? 'border border-red-500' : ''}`}
			>
				<span>{text}</span>
				<span
					className={`mt-1 self-end text-[10px] ${isMine ? 'text-white' : 'text-gray-600'}`}
				>
					{formatTime(created)}
					{(messageType === 'Updated' || (updated && updated !== created)) && (
						<span className="ml-1 text-[10px] text-gray-200 italic">(отредактировано)</span>
					)}
				</span>
			</div>

			{createPortal(
				<AnimatePresence>
					{menuVisible && menuPos && (
						<motion.div
							initial={{ opacity: 0, y: 8, scale: 0.95 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 8, scale: 0.95 }}
							transition={{ duration: 0.18, ease: 'easeOut' }}
							style={{
								position: 'fixed',
								top: menuPos.y,
								left: menuPos.x,
								zIndex: 9999,
							}}
						>
							<MessageContextMenu
								messageId={messageId}
								onEdit={handleEdit}
								onDelete={handleDelete}
								onClose={() => setMenuVisible(false)}
								isOpen={menuVisible}
								isMine={isMine}
							/>
						</motion.div>
					)}
				</AnimatePresence>,
				document.body
			)}
		</>
	);
}
