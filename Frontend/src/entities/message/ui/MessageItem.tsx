import { useState } from 'react';
import { useUnit } from 'effector-react';
import { $session } from '../../../features/auth/model/auth';
import { startEditing } from '../../../features/edit-message/model/editing';
import type { Message } from '../types/message.types';
import { MessageContextMenu } from './MessageContextMenu';
import { deleteMessageFx } from '../../../features/delit-message/model/deleteMessageFx';

type Props = Message & { chatId: string };

export function MessageItem({
	chatId,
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
	const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

	const personId = session?.personId;
	const isMine = pending || personId === senderId;

	const formatTime = (dateStr: string) => {
		const date = new Date(dateStr);
		return `${date.getHours().toString().padStart(2, '0')}:${date
			.getMinutes()
			.toString()
			.padStart(2, '0')}`;
	};

	const handleContextMenu = (e: React.MouseEvent) => {
		e.preventDefault();
		if (!isMine) return;
		setMenu({ x: e.clientX, y: e.clientY });
	};

	const handleEdit = () => start({ chatId, messageId, text });
	const handleDelete = () => delFx({ chatId, messageId });

	return (
		<>
			<div
				onContextMenu={handleContextMenu}
				className={`mb-1 flex max-w-[70%] cursor-pointer flex-col px-3 py-2 text-sm transition-all
					${isMine
			? 'ml-auto rounded-l-lg rounded-tr-lg bg-blue-500 text-white'
			: 'mr-auto rounded-tl-lg rounded-r-lg bg-gray-200 text-gray-900'}
					${pending ? 'italic opacity-70' : ''} 
					${error ? 'border border-red-500' : ''}`}
				title={isMine ? 'ПКМ — меню действий' : ''}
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

			{menu && (
				<MessageContextMenu
					x={menu.x}
					y={menu.y}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onClose={() => setMenu(null)}
				/>
			)}
		</>
	);
}
