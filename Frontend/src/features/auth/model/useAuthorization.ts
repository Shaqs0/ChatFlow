import { createEffect } from 'effector';
import { authorizationApi, type AuthorizationRequest } from '../api/authApi';
import { setSession } from './auth';

export const authorizeFx = createEffect(async (payload: AuthorizationRequest) => {
	const res = await authorizationApi(payload);
	setSession(res);
	return res;
});
