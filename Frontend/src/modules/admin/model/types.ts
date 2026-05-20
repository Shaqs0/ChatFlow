export type AdminPaged<T> = {
	total: number;
	limit: number;
	offset: number;
	items: T[];
};

export type AdminProfile = {
	id: number;
	email: string;
	role: string;
	createdAt: string;
	lastLoginAt: string | null;
	isDisabled: boolean;
};

export type UserReportStatus = 'Open' | 'InProgress' | 'Closed';

export type UserReportItem = {
	reportId: string;
	fromPersonId: string;
	targetPersonId: string;
	chatId?: string | null;
	messageId?: string | null;
	reason: string;
	text?: string | null;
	createdAt: string;
	status: UserReportStatus;
	resolution?: string | null;
};

export type AdminUserListItem = {
	personId: string;
	numberPhone: string;
	name: string | null;
	surname: string | null;
	tag: string | null;
	accountState: string;
	isOnline: boolean | null;
	lastSeenAt: string | null;
};

export type AdminUserDetail = {
	personId: string;
	numberPhone: string;
	email: string | null;
	accountState: string;
	registrationTime: string;
	registrationIp: string;
	name: string | null;
	surname: string | null;
	tag: string | null;
	description: string | null;
	isOnline: boolean | null;
	lastSeenAt: string | null;
};
