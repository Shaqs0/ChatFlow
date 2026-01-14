import { useMutation } from '@tanstack/react-query';
import { loginUser } from '@/features/auth/api/loginApi';
import type { LoginRequest, LoginResponse } from '@/features/auth/types/login.types';

export const useLogin = () => {
	return useMutation<LoginResponse, Error, LoginRequest>({
		mutationFn: loginUser, 
	});
};
