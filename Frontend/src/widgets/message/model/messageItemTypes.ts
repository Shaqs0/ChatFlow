import type { MouseEvent, PointerEvent, RefObject } from 'react';
import type { Message } from '@/entities/message/types/message.types';
import type { useMessageItemHandlers } from './useMessageItemHandlers';

export type MessageItemProps = Message & {
	chatId: string;
	isGroupChat?: boolean;
	isSecretChat?: boolean;
	isFirstFromSender?: boolean;
	showReadReceipt?: boolean;
	highlightInSearch?: boolean;
	replyTargetMessage?: Message | null;
	onJumpToMessage?: (messageId: string) => void;
};

export type MessageItemHandlers = ReturnType<typeof useMessageItemHandlers>;

export type MessageItemBubbleRootProps = {
	ref: RefObject<HTMLDivElement | null>;
	'data-message-root': '1';
	'data-message-id': string;
	role: 'presentation';
	onClick: () => void;
	onContextMenu: (e: MouseEvent) => void;
	onPointerDown: (e: PointerEvent) => void;
	onPointerMove: (e: PointerEvent) => void;
	onPointerUp: () => void;
	onPointerCancel: () => void;
};
