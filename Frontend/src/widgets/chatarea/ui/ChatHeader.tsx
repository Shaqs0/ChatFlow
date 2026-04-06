import { memo, useCallback } from 'react';
import type { ChatInfo } from '@/features/chat/types/chat.types';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';

interface ChatHeaderProps {
	chatInfo: ChatInfo;
	onPersonClick: (personId: string) => void;
}

function getInitials(title: string): string {
	const parts = title.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
	return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export const ChatHeader = memo<ChatHeaderProps>(({ chatInfo, onPersonClick }) => {
	const person = usePerson(chatInfo.personId);
	const displayTitle = formatPersonName(person, chatInfo.title);

	const handlePersonClick = useCallback(() => {
		onPersonClick(chatInfo.personId);
	}, [chatInfo.personId, onPersonClick]);

	return (
		<div className="flex-shrink-0 border-b border-slate-200/70 bg-white/85 p-4 backdrop-blur-sm">
			<div className="flex cursor-pointer items-center gap-2" onClick={handlePersonClick}>
				{chatInfo.imageUrl ? (
					<img src={chatInfo.imageUrl} alt={displayTitle} className="h-10 w-10 rounded-full object-cover" />
				) : (
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary/10 text-sm font-semibold text-brand-primary">
						{getInitials(displayTitle)}
					</div>
				)}
				<h2 className="text-lg font-semibold">{displayTitle}</h2>
			</div>
		</div>
	);
});


