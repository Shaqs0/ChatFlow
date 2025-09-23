import { Link, useNavigate } from '@tanstack/react-router';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Button } from '../../../../shared/ui/Button/Button';
import type { ILoginInput } from '../../types/login.types';
import { useLoginMutation } from '../../model/useLoginMutation';
import { ROUTES } from '../../../../shared/config/routes';

export function LoginForm() {
	const {
		register,
		handleSubmit,
		formState: { errors },
		reset,
	} = useForm<ILoginInput>();

	const navigate = useNavigate();
	const { mutate, isPending, isSuccess, error } = useLoginMutation();

	const onSubmit: SubmitHandler<ILoginInput> = (formData) => {
		mutate(formData, {
			onSuccess: () => {
				reset();
				navigate({ to: ROUTES.chats });
			},
		});
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className={`flex w-[400px] flex-col justify-center gap-5 rounded-2xl px-7 py-5 shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] ${
				isPending ? 'pointer-events-none opacity-70' : ''
			}`}
		>
			<p className="text-center text-2xl font-extrabold">Авторизация</p>

			<div className="mt-3">
				<input
					{...register('login', { required: 'Логин обязателен' })}
					placeholder="Логин"
					className="input_border"
					autoComplete="username"
					disabled={isPending}
				/>
				{errors.login && (
					<span className="text-sm text-red-500">{errors.login.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('password', {
						required: 'Пароль обязателен',
						minLength: { value: 6, message: 'Минимум 6 символов' },
					})}
					placeholder="Пароль"
					className="input_border"
					autoComplete="current-password"
					disabled={isPending}
				/>
				{errors.password && (
					<span className="text-sm text-red-500">{errors.password.message}</span>
				)}
			</div>

			<div className="mt-4 flex items-center justify-center">
				<Button variant="primary" disabled={isPending}>
					{isPending ? 'Загрузка...' : 'Войти'}
				</Button>
			</div>

			{isSuccess && (
				<p className="text-center text-sm font-semibold">Успешный вход!</p>
			)}

			{error instanceof Error && (
				<p className="text-center text-sm text-red-500">❌ {error.message}</p>
			)}

			<div className="mt-1 flex justify-between text-sm text-blue-600">
				<Link to={ROUTES.register} className="hover:underline">
          Нет аккаунта?
				</Link>
				<span className="cursor-pointer hover:underline">Вход по QR-коду</span>
			</div>
		</form>
	);
}
