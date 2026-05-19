import type { ReactNode } from 'react';
import { MESSAGE_BUBBLE_WIDTH_CLASSNAME } from '@/entities/message/ui/messageBubbleSizing';
import type { useMessageItemViewModel } from '../../model/useMessageItemViewModel';
import { GroupIncomingAvatar } from '../groupIncomingAvatar';
import { MessageItemSenderName } from '../messageItemSenderName';

type ViewModel = ReturnType<typeof useMessageItemViewModel>;

type Props = Pick<
	ViewModel,
	| 'senderId'
	| 'isFirstFromSender'
	| 'senderDisplayName'
	| 'bubbleRootProps'
	| 'bubbleInteractiveClass'
> & {
	bubble: ReactNode;
	overlays: ReactNode;
};

export function MessageItemGroupIncomingLayout({
	senderId,
	isFirstFromSender,
	senderDisplayName,
	bubbleRootProps,
	bubbleInteractiveClass,
	bubble,
	overlays,
}: Props) {
	return (
		<>
			<div className="flex w-full max-w-full gap-3 pointer-events-none">
				<div className="pointer-events-auto flex w-11 shrink-0 flex-col justify-end pb-0.5 pt-0.5">
					{isFirstFromSender ? (
						<GroupIncomingAvatar personId={senderId} />
					) : (
						<span className="block min-h-[2px] w-11" aria-hidden />
					)}
				</div>
				<div className="pointer-events-none flex min-h-0 min-w-0 flex-1 flex-col items-stretch gap-1">
					<div
						{...bubbleRootProps}
						className={`pointer-events-auto flex flex-col ${MESSAGE_BUBBLE_WIDTH_CLASSNAME} gap-1 self-start ${bubbleInteractiveClass}`}
					>
						{isFirstFromSender ? (
							<>
								<MessageItemSenderName senderId={senderId} displayName={senderDisplayName} />
								{bubble}
							</>
						) : (
							bubble
						)}
					</div>
				</div>
			</div>
			{overlays}
		</>
	);
}
