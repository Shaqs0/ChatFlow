import { api } from '@/shared/api/baseQuery';

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export type CreateUserReportBody = {
	targetPersonId: string;
	reason: string;
	text?: string;
	chatId?: string;
	messageId?: string;
};

export async function createUserReport(body: CreateUserReportBody): Promise<string> {
	const payload: Record<string, unknown> = {
		targetPersonId: body.targetPersonId,
		reason: body.reason,
	};
	if (body.chatId) payload.chatId = body.chatId;
	if (body.messageId) payload.messageId = body.messageId;
	if (body.text?.trim()) payload.text = body.text.trim();

	const { data } = await api.post<ApiEnvelope<string>>('/reports', payload);
	if (!data.successfully || data.data == null || String(data.data).trim() === '') {
		throw new Error(data.message || 'user report failed');
	}
	return data.data;
}
