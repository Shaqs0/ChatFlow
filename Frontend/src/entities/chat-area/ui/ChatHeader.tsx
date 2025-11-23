import { memo, useCallback } from 'react';
import type { ChatInfo } from '../../../features';

interface ChatHeaderProps {
  chatInfo: ChatInfo;
  onPersonClick: (personId: string) => void;
}

export const ChatHeader = memo<ChatHeaderProps>(({ chatInfo, onPersonClick }) => {
	const handlePersonClick = useCallback(() => {
		onPersonClick(chatInfo.personId);
	}, [chatInfo.personId, onPersonClick]);

	return (
		<div className="flex-shrink-0 border-b bg-gray-50 p-4">
			<div
				className="flex cursor-pointer items-center gap-2"
				onClick={handlePersonClick}
			>
				{chatInfo.imageUrl && (
					<img
						src={chatInfo.imageUrl}
						alt={chatInfo.title}
						className="h-10 w-10 rounded-full object-cover"
					/>
				)}
				<h2 className="text-lg font-semibold">{chatInfo.title}</h2>
			</div>
		</div>
	);
});