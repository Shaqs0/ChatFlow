import { useUnit } from 'effector-react';
import type { Message } from '../types/message.types';
import { $session } from '../../../features/auth/model/auth';

export function MessageItem({ text, created, pending, error, senderId }: Message) {
	const session = useUnit($session);
	const personId = session?.personId;
	
	const isMine = pending || personId === senderId;

	const formatTime = (dateStr: string) => {
		const date = new Date(dateStr);
		const hours = date.getHours().toString().padStart(2, '0');
		const minutes = date.getMinutes().toString().padStart(2, '0');
		return `${hours}:${minutes}`;
	};

	return (
		<div
			className={`mb-1 flex max-w-[70%] flex-col px-3 py-2 text-sm transition-all
				${isMine
			? 'ml-auto rounded-l-lg rounded-tr-lg bg-blue-500 text-white'
			: 'mr-auto rounded-tl-lg rounded-r-lg bg-gray-200 text-gray-900'
		}
				${pending ? 'italic opacity-70' : ''} 
				${error ? 'border border-red-500' : ''}`}
		>
			<span>{text}</span>
			<span
				className={`mt-1 self-end text-[10px] ${isMine ? 'text-white' : 'text-gray-600'}`}
			>
				{formatTime(created)}
			</span>
		</div>
	);
}
