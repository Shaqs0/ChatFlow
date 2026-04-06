import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { IMaskInput } from 'react-imask';
import { Button } from '../../../../shared/ui/Button/Button';
import { useRegister } from '../../model/useRegister';
import type { IRegistrationInput } from '../../types/register.types';
import { Link, useNavigate } from '@tanstack/react-router';
import { ROUTES } from '../../../../shared/config/routes';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export function RegisterForm() {
	const { t } = useTranslation();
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
			className={`flex flex-col justify-center gap-5 w-[400px] rounded-2xl shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] px-7 py-5 ${
				isPending ? 'opacity-70 pointer-events-none' : ''
			}`}
		>
			<p className="text-2xl font-extrabold text-center">{t('auth.register.title')}</p>

			<div className="mt-4">
				<input
					{...register('surname', { required: t('auth.register.validation.surnameRequired') })}
					placeholder={t('auth.register.surnamePlaceholder')}
					className="input_border"
					autoComplete="family-name"
					disabled={isPending}
				/>
				{errors.surname && (
					<span className="text-red-500 text-sm">{errors.surname.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					{...register('name', { required: t('auth.register.validation.nameRequired') })}
					placeholder={t('auth.register.namePlaceholder')}
					className="input_border"
					autoComplete="given-name"
					disabled={isPending}
				/>
				{errors.name && (
					<span className="text-red-500 text-sm">{errors.name.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<Controller
					name="login"
					control={control}
					rules={{
						required: t('auth.register.validation.phoneRequired'),
						pattern: {
							value: /^\d{10}$/,
							message: t('auth.register.validation.phoneInvalid'),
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
							placeholder={t('auth.register.phonePlaceholder')}
							className="input_border"
							autoComplete="tel"
							disabled={isPending}
						/>
					)}
				/>
				{errors.login && (
					<span className="text-red-500 text-sm">{errors.login.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('password', {
						required: t('auth.register.validation.passwordRequired'),
						minLength: { value: 10, message: t('auth.register.validation.passwordMinLength') },
					})}
					placeholder={t('auth.register.passwordPlaceholder')}
					className="input_border"
					autoComplete="new-password"
					disabled={isPending}
				/>
				{errors.password && (
					<span className="text-red-500 text-sm">{errors.password.message}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('confirmPassword', {
						required: t('auth.register.validation.confirmPasswordRequired'),
						validate: (value) => value === password || t('auth.register.validation.passwordMismatch'),
					})}
					placeholder={t('auth.register.confirmPasswordPlaceholder')}
					className="input_border"
					autoComplete="new-password"
					disabled={isPending}
				/>
				{errors.confirmPassword && (
					<span className="text-red-500 text-sm">{errors.confirmPassword.message}</span>
				)}
			</div>

			<div className="flex items-center justify-center mt-4">
				<Button variant="primary" size="auth" isLoading={isPending}>
					{t('auth.register.submit')}
				</Button>
			</div>

			{isSuccess && (
				<p className="font-semibold text-sm text-center">
					{t('auth.register.success')}
				</p>
			)}

			{error instanceof Error && (
				<p className="text-red-500 text-sm text-center">❌ {error.message}</p>
			)}
			<div className="flex justify-between text-sm text-blue-600 mt-1">
				<Link to={ROUTES.login} className="hover:underline">
					{t('auth.register.hasAccount')}
				</Link>
				<span className="cursor-pointer hover:underline">{t('auth.register.qrLogin')}</span>
			</div>
		</form>
		
	);
}
