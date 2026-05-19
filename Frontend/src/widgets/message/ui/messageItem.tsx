import { useMessageItemViewModel } from '../model/useMessageItemViewModel';
import type { MessageItemProps } from '../model/messageItemTypes';
import { MessageItemBubble } from './messageItemBubble';
import { MessageItemOverlays } from './messageItemOverlays';
import { ServiceMessageBanner } from './serviceMessageBanner';
import { MessageItemPrivateLayout } from './layouts/messageItemPrivateLayout';
import { MessageItemGroupMineLayout } from './layouts/messageItemGroupMineLayout';
import { MessageItemGroupIncomingLayout } from './layouts/messageItemGroupIncomingLayout';

export type { MessageItemProps } from '../model/messageItemTypes';

export function MessageItem(props: MessageItemProps) {
	const vm = useMessageItemViewModel(props);

	if (vm.serviceMessagePayload) {
		return <ServiceMessageBanner message={vm.serviceMessagePayload} />;
	}

	const bubble = <MessageItemBubble {...vm} />;
	const overlays = (
		<MessageItemOverlays
			chatId={vm.chatId}
			messageId={vm.messageId}
			senderId={vm.senderId}
			isMine={vm.isMine}
			handlers={vm.handlers}
		/>
	);

	if (!vm.isGroupChat) {
		return (
			<MessageItemPrivateLayout
				isMine={vm.isMine}
				bubbleRootProps={vm.bubbleRootProps}
				bubbleHitboxClass={vm.bubbleHitboxClass}
				bubble={bubble}
				overlays={overlays}
			/>
		);
	}

	if (vm.isMine) {
		return (
			<MessageItemGroupMineLayout
				bubbleRootProps={vm.bubbleRootProps}
				bubbleHitboxClass={vm.bubbleHitboxClass}
				bubble={bubble}
				overlays={overlays}
			/>
		);
	}

	return (
		<MessageItemGroupIncomingLayout
			senderId={vm.senderId}
			isFirstFromSender={vm.isFirstFromSender}
			senderDisplayName={vm.senderDisplayName}
			bubbleRootProps={vm.bubbleRootProps}
			bubbleInteractiveClass={vm.bubbleInteractiveClass}
			bubble={bubble}
			overlays={overlays}
		/>
	);
}
