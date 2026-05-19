import { createEvent, createStore } from 'effector';

export type SessionIdentity = {
	personId: string;
	deviceId: string;
};

export const setSessionIdentity = createEvent<SessionIdentity | null>();

export const $sessionIdentity = createStore<SessionIdentity | null>(null).on(
	setSessionIdentity,
	(_, identity) => identity,
);
