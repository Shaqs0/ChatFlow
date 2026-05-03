import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { Button } from '../../../../shared/ui/Button/Button';
import { useRegister } from '../../model/useRegister';
import { Link, useNavigate } from '@tanstack/react-router';
import { ROUTES } from '../../../../shared/config/routes';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { PhoneInput } from '@/shared/ui/PhoneInput/PhoneInput';
import { registerSchema, type RegisterFormValues } from '../../model/authSchemas';
import { AUTH_NAME_MAX_LENGTH, AUTH_PASSWORD_MAX_LENGTH } from '../../config/constants';
import { applySchemaErrors } from '../../lib/applySchemaErrors';
import { getAuthErrorMessage } from '@/shared/lib/getAuthErrorMessage';

export function RegisterForm() {
	const { t, i18n } = useTranslation();
	const {
		register,
		handleSubmit,
		control,
		setError,
		clearErrors,
		formState: { errors },
		reset,
	} = useForm<RegisterFormValues>({
		defaultValues: {
			surname: '',
			name: '',
			login: '',
			password: '',
			confirmPassword: '',
		},
	});
	const { mutate, isPending, error } = useRegister();
	const navigate = useNavigate();

	const onSubmit: SubmitHandler<RegisterFormValues> = ({ ...rest }) => {
		clearErrors();
		const parsed = registerSchema.safeParse(rest);
		if (!parsed.success) {
			applySchemaErrors(parsed.error.issues, setError, [
				'surname',
				'name',
				'login',
				'password',
				'confirmPassword',
			]);
			return;
		}

		mutate(
			rest,
			{
				onSuccess: () => {
					reset();
					toast.success(
						<div className="flex flex-col gap-1 py-0.5 pr-1">
							<span className="text-[0.9375rem] font-semibold leading-tight">{t('auth.register.toastTitle')}</span>
							<span className="text-xs font-normal leading-snug opacity-90">{t('auth.register.toastSubtitle')}</span>
						</div>,
						{ autoClose: 3500 },
					);
					setTimeout(() => navigate({ to: ROUTES.login }), 450);
				},
			}
		);
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className={`mx-auto flex w-full max-w-[400px] min-w-0 flex-col justify-center gap-5 rounded-2xl border border-transparent bg-white/95 px-4 py-5 shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] dark:border-slate-700/60 dark:bg-slate-900/95 dark:text-slate-100 sm:px-7 ${
				isPending ? 'pointer-events-none opacity-70' : ''
			}`}
		>
			<p className="text-2xl font-extrabold text-center">{t('auth.register.title')}</p>

			<div className="mt-4">
				<input
					{...register('surname')}
					placeholder={t('auth.register.surnamePlaceholder')}
					className="input_border"
					autoComplete="family-name"
					maxLength={AUTH_NAME_MAX_LENGTH}
					disabled={isPending}
				/>
				{errors.surname && (
					<span className="text-red-500 text-sm">{t(errors.surname.message ?? 'auth.register.validation.surnameRequired')}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					{...register('name')}
					placeholder={t('auth.register.namePlaceholder')}
					className="input_border"
					autoComplete="given-name"
					maxLength={AUTH_NAME_MAX_LENGTH}
					disabled={isPending}
				/>
				{errors.name && (
					<span className="text-red-500 text-sm">{t(errors.name.message ?? 'auth.register.validation.nameRequired')}</span>
				)}
			</div>

			<div className="mt-0.5">
				<Controller
					name="login"
					control={control}
					render={({ field }) => (
						<PhoneInput
							value={field.value}
							onChange={(value) => field.onChange(value ?? '')}
							error={Boolean(errors.login)}
							disabled={isPending}
							placeholder={t('auth.phone.placeholder')}
						/>
					)}
				/>
				{errors.login && (
					<span className="text-red-500 text-sm">{t(errors.login.message ?? 'auth.register.validation.phoneRequired')}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('password')}
					placeholder={t('auth.register.passwordPlaceholder')}
					className="input_border"
					autoComplete="new-password"
					maxLength={AUTH_PASSWORD_MAX_LENGTH}
					disabled={isPending}
				/>
				{errors.password && (
					<span className="text-red-500 text-sm">{t(errors.password.message ?? 'auth.register.validation.passwordRequired')}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('confirmPassword')}
					placeholder={t('auth.register.confirmPasswordPlaceholder')}
					className="input_border"
					autoComplete="new-password"
					maxLength={AUTH_PASSWORD_MAX_LENGTH}
					disabled={isPending}
				/>
				{errors.confirmPassword && (
					<span className="text-red-500 text-sm">{t(errors.confirmPassword.message ?? 'auth.register.validation.confirmPasswordRequired')}</span>
				)}
			</div>

			<div className="flex items-center justify-center mt-4">
				<Button variant="primary" size="auth" isLoading={isPending}>
					{t('auth.register.submit')}
				</Button>
			</div>

			{error && (
				<p className="text-red-500 text-sm text-center" role="alert">
					{getAuthErrorMessage(error, t, i18n.language)}
				</p>
			)}
			<div className="mt-1 flex justify-between text-sm text-blue-600 dark:text-blue-400">
				<Link to={ROUTES.login} className="hover:underline">
					{t('auth.register.hasAccount')}
				</Link>
				<span className="cursor-pointer hover:underline">{t('auth.register.qrLogin')}</span>
			</div>
		</form>

	);
}
