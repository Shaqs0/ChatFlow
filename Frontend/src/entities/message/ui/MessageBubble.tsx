import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatTime } from '@/shared/lib/formatTime';
import type { Message } from '../types/message.types';

type Props = Pick<Message, 'text' | 'created' | 'updated' | 'pending' | 'error' | 'messageType'> & {
	isMine: boolean;
	onClick: (e: React.MouseEvent) => void;
};

export const MessageBubble = forwardRef<HTMLDivElement, Props>(
	({ text, isMine, pending, error, created, updated, messageType, onClick }, ref) => {
		const { t } = useTranslation();

		return (
			<div
				ref={ref}
				onClick={onClick}
				className={`mb-1 flex max-w-[70%] cursor-pointer flex-col px-3 py-2 text-sm transition-all
          ${isMine
						? 'ml-auto rounded-l-lg rounded-tr-lg bg-blue-500 text-white dark:bg-blue-600'
						: 'mr-auto rounded-tl-lg rounded-r-lg bg-gray-200 text-gray-900 dark:bg-slate-700 dark:text-slate-100'}
          ${pending ? 'italic opacity-70' : ''}
          ${error ? 'border border-red-500 dark:border-red-400' : ''}`}
			>
				<span>{text}</span>
				<span
					className={`mt-1 self-end text-[10px] ${isMine ? 'text-white/90' : 'text-gray-600 dark:text-slate-400'}`}
				>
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
	},
);

MessageBubble.displayName = 'MessageBubble';
