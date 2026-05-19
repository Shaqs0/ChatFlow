import type { GroupDetails } from '@/entities/group';

export type GroupSettingsPanelProps = {
	chatId: string;
	details: GroupDetails | null;
	isOpen: boolean;
	onClose: () => void;
	/** Refetch useChatInfoQuery после изменений (участники, метаданные) */
	onChatInfoRefresh: () => Promise<unknown>;
};

export type GroupInvitePreview = {
	inviteUrl: string;
	expiresUrl: string;
	maxPersonUrl: number;
	currentPersonUrl: number;
};
