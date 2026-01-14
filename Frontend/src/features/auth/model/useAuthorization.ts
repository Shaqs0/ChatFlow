import { createEffect } from 'effector';
import { authorizationApi} from '@/features/auth/api/authApi';
import { setSession } from '@/features/auth/model/auth';
import type { AuthorizationRequest } from '@/features/auth/types/auth.types';

export const authorizeFx = createEffect(async (payload: AuthorizationRequest) => {
	const res = await authorizationApi(payload);
	setSession(res);
	return res;
});
