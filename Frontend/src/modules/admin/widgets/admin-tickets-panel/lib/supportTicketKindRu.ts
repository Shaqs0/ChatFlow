import type { SupportTicketKind } from '@/modules/admin/model/supportTicketTypes';

export function supportTicketKindLabelRu(kind: SupportTicketKind): string {
	switch (kind) {
		case 'ForgotPassword':
			return 'Пароль';
		case 'Help':
			return 'Помощь';
		default:
			return 'Другое';
	}
}
