export type ChatInfo =
	| {
			type: 'private';
			chatId: string;
			personId: string;
			title: string;
			imageUrl: string;
	  }
	| {
			type: 'group';
			chatId: string;
			title: string;
			imageUrl: string;
	  };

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
	};
}

export type ChatInfoResponse = PrivateChatInfoResponse;