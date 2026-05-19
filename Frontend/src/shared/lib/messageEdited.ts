export type MessageEditMeta = {
	messageType?: string;
	created?: string;
	updated?: string;
};


export function messageShowsEditedLabel(message: MessageEditMeta): boolean {
	if (message.messageType !== 'Updated') return false;
	if (!message.created || !message.updated) return false;
	const c = new Date(message.created).getTime();
	const u = new Date(message.updated).getTime();
	if (!Number.isFinite(c) || !Number.isFinite(u)) return false;
	
	return u - c >= 500;
}
