import { useMutation } from '@tanstack/react-query';
import { registerUser } from '../api/registerApi';
import type { RegistrationRequest } from '../types/register.types';

export const useRegister = () => {
	return useMutation({
		mutationFn: async (variables: RegistrationRequest) => {
			return registerUser({
				login: variables.login,
				password: variables.password,
				surname: variables.surname,
				name: variables.name,
			});
		},
	});
};
