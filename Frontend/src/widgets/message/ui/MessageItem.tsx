import { useEffect, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { createPortal } from 'react-dom';
import { $auth } from '@/features/auth/model/auth';
import { startEditing } from '@/features/edit-message/model/editing';
import { deleteMessageFx } from '@/features/delete-message/model/deleteMessageFx';
import { $chatInfo } from '@/features/chat/model/chatInfo';
import { MessageBubble } from '@/entities/message/ui/MessageBubble';
import { MessageContextMenu } from './MessageContextMenu';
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
	const auth = useUnit($auth);
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;

	const isMine = pending || auth?.personId === senderId;

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const messageRef = useRef<HTMLDivElement>(null);

	const handleClick = (_e: React.MouseEvent) => {
		if (!messageRef.current) return;
		const rect = messageRef.current.getBoundingClientRect();
		const menuWidth = 200;
		const margin = 10;
		const rawX = isMine ? rect.right - menuWidth : rect.left;
		const maxX = window.innerWidth - menuWidth - margin;
		const x = Math.min(Math.max(rawX, margin), Math.max(margin, maxX));
		setMenuPos({
			x,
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
			const target = e.target as Node;
			const menuElement = document.querySelector('[data-message-context-menu="true"]');
			if (menuElement?.contains(target)) return;
			if (!messageRef.current?.contains(target)) setMenuVisible(false);
		};
		if (menuVisible) document.addEventListener('mousedown', handleOutside);
		return () => document.removeEventListener('mousedown', handleOutside);
	}, [menuVisible]);

	return (
		<>
			<MessageBubble
				ref={messageRef}
				text={text}
				isMine={isMine}
				pending={pending}
				error={error}
				created={created}
				updated={updated}
				messageType={messageType}
				onClick={handleClick}
			/>

			{createPortal(
				<MessageContextMenu
					messageId={messageId}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onClose={() => setMenuVisible(false)}
					isOpen={menuVisible && menuPos !== null}
					isMine={isMine}
					anchorPosition={menuPos ?? { x: 0, y: 0 }}
					containerRef={messageRef}
				/>,
				document.body,
			)}
		</>
	);
}
