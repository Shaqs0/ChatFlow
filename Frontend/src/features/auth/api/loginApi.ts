import { api } from '../../../shared/api/baseQuery';
import type { LoginRequest, LoginResponse, ILoginInput } from '../types/login.types';
import { generateKeyPairSPKI } from '../../../shared/crypto/webcrypto';
import { createAndStoreKeys } from '../../../shared/crypto/createAndStoreKeys';

export const loginUser = async (data: LoginRequest): Promise<LoginResponse> => {
	await createAndStoreKeys(data.login, data.password);

	const { publicKeySPKI } = await generateKeyPairSPKI();

	const payload: ILoginInput = {
		...data,
		publicKey: publicKeySPKI,
	};

	const response = await api.post<LoginResponse>('/auth/authorization', payload);

	return response.data;
};

export const loginUserWithKeys = async (data: ILoginInput): Promise<LoginResponse> => {
	const response = await api.post<LoginResponse>('/auth/authorization', data);
	return response.data;
};
