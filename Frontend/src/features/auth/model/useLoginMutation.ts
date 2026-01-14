import { useMutation } from '@tanstack/react-query';
import { authorizationApi, profilesApi } from '@/features/auth/api/authApi';
import { setSession, setAuthData } from '@/features/auth/model/auth';
import type { ILoginInput } from '@/features/auth/types/login.types';
import { getItem } from '@/shared/storage/secureStore';
import { createAndStoreKeys } from '@/shared/crypto/createAndStoreKeys';

export function useLoginMutation() {
	return useMutation({
		mutationFn: async (formData: ILoginInput) => {
			let publicKey = await getItem<string>(`publicKey:${formData.login}`);
			if (!publicKey) {
				console.warn('Ключи не найдены, создаём новые…');
				await createAndStoreKeys(formData.login, formData.password);
				publicKey = await getItem<string>(`publicKey:${formData.login}`);
				if (!publicKey) {
					throw new Error('Не удалось создать публичный ключ');
				}
			}
			const session = await authorizationApi({
				login: formData.login,
				password: formData.password,
				publicKey
			});

			setSession(session);

			const profile = await profilesApi();
			setAuthData(profile);

			return { session, profile };
		},
	});
}