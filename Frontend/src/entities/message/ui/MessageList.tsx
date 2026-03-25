import { MessageItem } from './MessageItem';
import type { Message } from '../types/message.types';
import type { RefObject } from 'react';

type Props = {
	messages: Message[];
	chatId: string;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	onScroll: () => void;
};

export function MessageList({
	messages,
	containerRef,
	endRef,
	onScroll,
}: Props) {
	const currentYear = new Date().getFullYear();

	const formatDate = (dateStr: string) => {
		const date = new Date(dateStr);
		const options: Intl.DateTimeFormatOptions = {
			day: 'numeric',
			month: 'long',
		};
		if (date.getFullYear() !== currentYear) {
			options.year = 'numeric';
		}
		return date.toLocaleDateString('ru-RU', options);
	};

	const grouped = messages.reduce<Record<string, Message[]>>((acc, msg) => {
		const dateKey = new Date(msg.created!).toISOString().split('T')[0];
		if (!acc[dateKey]) acc[dateKey] = [];
		acc[dateKey].push(msg);
		return acc;
	}, {});

	const sortedDates = Object.keys(grouped).sort((a, b) =>
		new Date(a).getTime() - new Date(b).getTime()
	);

	return (
		<div
			ref={containerRef}
			onScroll={onScroll}
			className="flex flex-col gap-2 overflow-y-auto pb-1"
		>
			{sortedDates.map((dateKey) => (
				<div key={dateKey} className="flex flex-col">
					<div className="relative my-3 flex items-center justify-center select-none">
						<div className="absolute h-px w-full bg-gray-300" />
						<span className="relative bg-white px-3 text-xs text-gray-500">
							{formatDate(dateKey)}
						</span>
					</div>

					{grouped[dateKey]
						.sort(
							(a, b) =>
								new Date(a.created!).getTime() -
								new Date(b.created!).getTime()
						)
						.map((msg) => (
							<MessageItem
								key={msg.messageId}
								{...msg}

							/>
						))}

				</div>
			))}

			<div ref={endRef} />
		</div>
	);
}
