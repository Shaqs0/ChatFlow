import { createEffect } from 'effector';
import {
	pinMessageForMe,
	unpinMessageForMe,
	pinMessageForAll,
	unpinMessageForAll,
	type PinMessageParams,
} from '../api/pinMessage';

export const pinMessageForMeFx = createEffect(async (params: PinMessageParams) => {
	const response = await pinMessageForMe(params);
	return response.data;
});

export const unpinMessageForMeFx = createEffect(async (params: PinMessageParams) => {
	const response = await unpinMessageForMe(params);
	return response.data;
});

export const pinMessageForAllFx = createEffect(async (params: PinMessageParams) => {
	const response = await pinMessageForAll(params);
	return response.data;
});

export const unpinMessageForAllFx = createEffect(async (params: PinMessageParams) => {
	const response = await unpinMessageForAll(params);
	return response.data;
});
