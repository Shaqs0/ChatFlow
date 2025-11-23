import { createEffect } from 'effector';
import { authorizationApi} from '../api/authApi';
import { setSession } from './auth';
import type { AuthorizationRequest } from '../types/auth.types';

export const authorizeFx = createEffect(async (payload: AuthorizationRequest) => {
	const res = await authorizationApi(payload);
	setSession(res);
	return res;
});
