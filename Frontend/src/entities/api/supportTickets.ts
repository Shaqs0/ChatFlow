import { api } from '@/shared/api/baseQuery';

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export type SupportTicketKind = 0 | 1 | 2;

export type CreateSupportTicketBody = {
	kind: SupportTicketKind;
	subject: string;
	text: string;
};

export async function createSupportTicket(body: CreateSupportTicketBody): Promise<string> {
	const { data } = await api.post<ApiEnvelope<string>>('/support/tickets', body);
	if (!data.successfully || data.data == null || String(data.data).trim() === '') {
		throw new Error(data.message || 'support ticket failed');
	}
	return data.data;
}
