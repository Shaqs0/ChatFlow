import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { IMaskInput } from 'react-imask';
import { Button } from '@/shared/ui/Button/Button';
import { useRegister } from '@/features/auth/model/useRegister';
import type { IRegistrationInput } from '@/features/auth/types/register.types';
import { Link, useNavigate } from '@tanstack/react-router';
import { ROUTES } from '@/shared/config/routes';
import { useState } from 'react';

export function RegisterForm() {
	const {
		register,
		handleSubmit,
		watch,
		control,
		formState: { errors },
		reset,
	} = useForm<IRegistrationInput>();

	const password = watch('password');
	const { mutate, isPending, error } = useRegister();
	const [isSuccess, setIsSuccess] = useState(false);
	const navigate = useNavigate();

	const onSubmit: SubmitHandler<IRegistrationInput> = ({ ...rest }) => {
		let formattedLogin = rest.login;
		if (formattedLogin.startsWith('9')) {
			formattedLogin = '8' + formattedLogin;
		}

		mutate(
			{ ...rest, login: formattedLogin },
			{
				onSuccess: () => {
					reset();
					setIsSuccess(true);
					setTimeout(() => navigate({ to: ROUTES.login }), 1500);
				},
			}
		);
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className={`flex w-[400px] flex-col justify-center gap-5 rounded-2xl px-7 py-5 shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] ${
				isPending ? 'pointer-events-none opacity-70' : ''
			}`}
		>
			<p className="text-center text-2xl font-extrabold">Регистрация</p>

			<div className="mt-4">
				<input
					{...register('surname', { required: 'Фамилия обязательна' })}
					placeholder="Фамилия"
					className="input_border"
					autoComplete="family-name"
					disabled={isPending}
				/>
				{errors.surname && (
					<span className="text-sm text-red-500">{errors.surname.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					{...register('name', { required: 'Имя обязательно' })}
					placeholder="Имя"
					className="input_border"
					autoComplete="given-name"
					disabled={isPending}
				/>
				{errors.name && (
					<span className="text-sm text-red-500">{errors.name.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<Controller
					name="login"
					control={control}
					rules={{
						required: 'Телефон обязателен',
						pattern: {
							value: /^\d{10}$/,
							message: 'Неверный формат телефона',
						},
					}}
					defaultValue=""
					render={({ field: { onChange, onBlur, value, ref } }) => (
						<IMaskInput
							mask="+7 (000) 000-00-00"
							unmask="typed"
							value={value}
							onAccept={onChange}
							onBlur={onBlur}
							inputRef={ref}
							placeholder="+7 (900) 000-00-00"
							className="input_border"
							autoComplete="tel"
							disabled={isPending}
						/>
					)}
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
						minLength: { value: 10, message: 'Минимум 10 символов' },
					})}
					placeholder="Пароль"
					className="input_border"
					autoComplete="new-password"
					disabled={isPending}
				/>
				{errors.password && (
					<span className="text-sm text-red-500">{errors.password.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('confirmPassword', {
						required: 'Повтор пароля обязателен',
						validate: (value) => value === password || 'Пароли не совпадают',
					})}
					placeholder="Повтор пароля"
					className="input_border"
					autoComplete="new-password"
					disabled={isPending}
				/>
				{errors.confirmPassword && (
					<span className="text-sm text-red-500">{errors.confirmPassword.message}</span>
				)}
			</div>

			<div className="mt-4 flex items-center justify-center">
				<Button variant="primary" disabled={isPending}>
					{isPending ? 'Загрузка...' : 'Зарегистрироваться'}
				</Button>
			</div>

			{isSuccess && (
				<p className="text-center text-sm font-semibold">
					Регистрация успешна!
				</p>
			)}

			{error instanceof Error && (
				<p className="text-center text-sm text-red-500">❌ {error.message}</p>
			)}
			<div className="mt-1 flex justify-between text-sm text-blue-600">
				<Link to={ROUTES.login} className="hover:underline">
								Есть аккаунт?
				</Link>
				<span className="cursor-pointer hover:underline">Вход по QR-коду</span>
			</div>
		</form>
		
	);
}
