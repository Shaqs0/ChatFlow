import { useEffect, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { $auth } from '../../../features/auth/model/auth';
import { startEditing } from '../../../features/edit-message/model/editing';
import { deleteMessageFx } from '../../../features/delete-message/model/deleteMessageFx';
import { $chatInfo } from '../../../features/chat/model/chatInfo';
import { MessageContextMenu } from './MessageContextMenu';
import type { Message } from '../types/message.types';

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
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;

	const personId = auth?.personId;
	const isMine = pending || personId === senderId;

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const messageRef = useRef<HTMLDivElement>(null);

	const formatTime = (dateStr?: string) => {
		if (!dateStr) return '';
		const date = new Date(dateStr);
		return `${date.getHours().toString().padStart(2, '0')}:${date
			.getMinutes()
			.toString()
			.padStart(2, '0')}`;
	};

	const handleClick = (_e: React.MouseEvent) => {
		if (!messageRef.current) return;

		const rect = messageRef.current.getBoundingClientRect();

		setMenuPos({
			x: rect.left + rect.width / 2 - 88,
			y: rect.top - 70,
		});
		setMenuVisible(true);
	};

	const handleEdit = () => {
		if (!chatId) return;
		start({ chatId, messageId, text });
	};
	const handleDelete = () => {
		if (!chatId) return;
		delFx({ chatId, messageId });
	};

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
						<span className="ml-1 text-[10px] text-gray-200 italic">({t('message.edited')})</span>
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
