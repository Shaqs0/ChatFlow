import { useTranslation } from 'react-i18next';
import { formatTime } from '@/shared/lib/formatTime';
import type { Message } from '../types/message.types';

type Props = Pick<Message, 'text' | 'created' | 'updated' | 'pending' | 'error' | 'messageType'> & {
	isMine: boolean;
	appearance?: 'default' | 'groupIncoming';
	stretchToColumn?: boolean;
};

export function MessageBubble({
	text,
	isMine,
	pending,
	error,
	created,
	updated,
	messageType,
	appearance = 'default',
	stretchToColumn = false,
}: Props) {
	const { t } = useTranslation();

	const widthCls = stretchToColumn
		? 'w-full min-w-0 max-w-none'
		: 'max-w-[min(78vw,28rem)] sm:max-w-[75%]';

	const tone = isMine
		? 'rounded-2xl rounded-br-md bg-blue-500 text-white shadow-sm dark:bg-blue-600 dark:shadow-black/20'
		: appearance === 'groupIncoming'
			? 'rounded-2xl rounded-tl-md bg-white text-slate-900 shadow-[0_1px_0.5px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] dark:bg-[#2b5278] dark:text-slate-100 dark:ring-white/[0.08] dark:shadow-black/25'
			: 'rounded-2xl rounded-tl-md bg-gray-200 text-gray-900 dark:bg-slate-700 dark:text-slate-100';

	const timeTone = isMine
		? 'text-white/90'
		: appearance === 'groupIncoming'
			? 'text-slate-500 dark:text-slate-300/90'
			: 'text-gray-600 dark:text-slate-400';

	return (
		<div
			className={`flex flex-col px-3 py-2 text-[15px] leading-snug transition-all ${widthCls} ${tone} ${pending ? 'italic opacity-70' : ''} ${error ? 'border border-red-500 dark:border-red-400' : ''}`}
		>
			<span className="whitespace-pre-wrap break-words">{text}</span>
			<span className={`mt-1.5 self-end text-[11px] tabular-nums ${timeTone}`}>
				{formatTime(created)}
				{(messageType === 'Updated' || (updated && updated !== created)) && (
					<span
						className={`ml-1 text-[10px] italic ${isMine ? 'text-white/70' : 'text-gray-500 dark:text-slate-500'}`}
					>
						({t('message.edited')})
					</span>
				)}
			</span>
		</div>
	);
}
