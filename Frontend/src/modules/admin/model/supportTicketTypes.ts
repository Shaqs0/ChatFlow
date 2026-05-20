/** Совпадает с `SupportTicketStatus` на бэкенде. */
export type SupportTicketStatus = 'Open' | 'InProgress' | 'Closed';

/** Совпадает с `SupportTicketKind` на бэкенде. */
export type SupportTicketKind = 'ForgotPassword' | 'Help' | 'Other';

export type SupportTicketItem = {
	ticketId: string;
	fromPersonId: string;
	kind: SupportTicketKind;
	subject: string;
	text: string;
	createdAt: string;
	status: SupportTicketStatus;
	assignedAdminId: number | null;
	lastReplyAt: string | null;
};
