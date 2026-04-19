export type ConfirmState =
	| { type: 'logout' }
	| { type: 'deleteSession'; sessionId: string }
	| { type: 'deleteAllOtherSessions' }
	| { type: 'deleteImage'; imageId: string }
	| null;

