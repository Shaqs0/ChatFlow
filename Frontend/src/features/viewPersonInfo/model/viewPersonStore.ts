import { createEvent, createStore } from 'effector';

export const openPersonInfo = createEvent<string>(); 
export const closePersonInfo = createEvent();

export const $openedPersonId = createStore<string | null>(null)
	.on(openPersonInfo, (_, id) => id)
	.reset(closePersonInfo);
