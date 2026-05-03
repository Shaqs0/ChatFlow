import { useEffect, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { createPortal } from 'react-dom';
import { $auth } from '@/features/auth/model/auth';
import { startEditing } from '@/features/edit-message/model/editing';
import { deleteMessageFx } from '@/features/delete-message/model/deleteMessageFx';
import { MessageBubble } from '@/entities/message/ui/MessageBubble';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { MessageContextMenu } from './MessageContextMenu';
import { ServiceMessageBanner } from './ServiceMessageBanner';
import { openPersonInfo } from '@/features/view-person-info/model/view-person-store';
import type { Message } from '@/entities/message/types/message.types';

type Props = Message & {
	chatId: string;
	isGroupChat?: boolean;
	isFirstFromSender?: boolean;
	showReadReceipt?: boolean;
};

function GroupIncomingAvatar({ personId }: { personId: string }) {
	const person = usePerson(personId);
	const fullName = formatPersonName(person, '');
	const avatar =
		person?.image?.url ||
		`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || '?')}&background=E9EEF5&color=1D4ED8`;

	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				openPersonInfo(personId);
			}}
			className="h-11 w-11 shrink-0 rounded-full p-0 shadow-md ring-2 ring-white transition hover:opacity-90 hover:ring-sky-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:ring-slate-800/90"
			aria-label={fullName || personId}
		>
			<img src={avatar} alt="" className="h-full w-full rounded-full object-cover" />
		</button>
	);
}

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
	serviceMessage,
	attachments,
	isGroupChat = false,
	isFirstFromSender = true,
	showReadReceipt = false,
}: Props) {
	const auth = useUnit($auth);
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);

	const isMine = pending || auth?.personId === senderId;
	const senderPerson = usePerson(!isMine && isGroupChat ? senderId : null);

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const messageRef = useRef<HTMLDivElement>(null);

	const handleClick = (_e: React.MouseEvent) => {
		if (serviceMessage) return;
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

	if (serviceMessage) {
		const serviceMsg: Message = {
			messageId,
			chatId,
			text,
			senderId,
			messageType,
			serviceMessage,
			created,
			updated,
		};
		return <ServiceMessageBanner message={serviceMsg} />;
	}

	const stretchGroupBubble = Boolean(isGroupChat && !isMine && isFirstFromSender);

	const bubble = (
		<MessageBubble
			text={text}
			isMine={isMine}
			isGroupChat={isGroupChat}
			pending={pending}
			error={error}
			created={created}
			updated={updated}
			messageType={messageType}
			appearance={isGroupChat && !isMine ? 'groupIncoming' : 'default'}
			stretchToColumn={stretchGroupBubble}
			chatId={chatId}
			messageId={messageId}
			attachments={attachments}
			groupReadReceipt={showReadReceipt}
		/>
	);

	const menuPortal =
		menuVisible && menuPos ? (
			createPortal(
				<MessageContextMenu
					chatId={chatId}
					messageId={messageId}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onClose={() => setMenuVisible(false)}
					isOpen
					isMine={isMine}
					anchorPosition={menuPos}
					containerRef={messageRef}
				/>,
				document.body,
			)
		) : null;

	if (!isGroupChat) {
		return (
			<>
				<div
					ref={messageRef}
					role="presentation"
					onClick={handleClick}
					className={`flex w-full cursor-pointer ${isMine ? 'justify-end' : 'justify-start'}`}
				>
					{bubble}
				</div>
				{menuPortal}
			</>
		);
	}

	if (isMine) {
		return (
			<>
				<div
					ref={messageRef}
					role="presentation"
					onClick={handleClick}
					className="flex w-full min-w-0 cursor-pointer justify-end"
				>
					<div className="min-w-0 w-full max-w-[min(78vw,28rem)] text-right sm:max-w-[75%]">
						{bubble}
					</div>
				</div>
				{menuPortal}
			</>
		);
	}

	const fullName = formatPersonName(senderPerson, senderId).trim() || '…';

	return (
		<>
			<div
				ref={messageRef}
				role="presentation"
				onClick={handleClick}
				className="flex w-full max-w-full cursor-pointer gap-3"
			>
				<div className="flex w-11 shrink-0 flex-col justify-end pb-0.5 pt-0.5">
					{isFirstFromSender ? (
						<GroupIncomingAvatar personId={senderId} />
					) : (
						<span className="block min-h-[2px] w-11" aria-hidden />
					)}
				</div>
				<div className="flex min-w-0 flex-1 flex-col items-stretch gap-1">
					{isFirstFromSender ? (
						<div className="inline-flex max-w-[min(78vw,28rem)] min-w-0 flex-col gap-1 self-start sm:max-w-[75%]">
							<span className="break-words pl-0.5 text-[15px] font-semibold leading-tight tracking-tight text-[#2b9ce6] dark:text-sky-400">
								{fullName}
							</span>
							{bubble}
						</div>
					) : (
						<div className="flex justify-start">{bubble}</div>
					)}
				</div>
			</div>
			{menuPortal}
		</>
	);
}
