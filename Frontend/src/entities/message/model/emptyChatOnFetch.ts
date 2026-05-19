import { createEvent } from 'effector';

export const emptyChatOnMessagesFetch = createEvent<{ chatId: string }>();
