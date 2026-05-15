/**
 * Тип чата, как его видит фронт.
 * `secret` — флаг E2E-шифрования (SecretPrivate / SecretGroup на бэке).
 */
export type PrivateChatInfo = {
	type: 'private';
	secret: boolean;
	/** Чат «Избранное» на бэке (ChatType.Favorites) — без пункта перехода в секретный. */
	isFavorites?: boolean;
	chatId: string;
	personId: string;
	title: string;
	imageUrl: string;
};

export type GroupChatInfo = {
	type: 'group';
	secret: boolean;
	chatId: string;
	title: string;
	imageUrl: string;
};

export type ChatInfo = PrivateChatInfo | GroupChatInfo;

/** Совпадает с ChatType на бэке (см. Backend/ChatFlow/Enums/ChatType.cs). */
export type BackendChatType =
	| 'User'
	| 'Private'
	| 'Favorites'
	| 'SecretPrivate'
	| 'Group'
	| 'SecretGroup';

export interface PrivateChatInfoResponse {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: {
		chatId: string;
		personId: string;
		title: string;
		imageUrl: string;
		/** Тип чата от бэкенда. Может прийти как enum-имя или числовой индекс. */
		Type?: BackendChatType | number;
		type?: BackendChatType | number;
	};
}

export type ChatInfoResponse = PrivateChatInfoResponse;
