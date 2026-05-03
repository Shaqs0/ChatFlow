import { Link, useNavigate } from '@tanstack/react-router';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Button } from '../../../../shared/ui/Button/Button';
import { PhoneInput } from '@/shared/ui/PhoneInput/PhoneInput';
import { useLoginMutation } from '../../model/useLoginMutation';
import { ROUTES } from '../../../../shared/config/routes';
import { loginSchema, type LoginFormValues } from '../../model/authSchemas';
import { AUTH_PASSWORD_MAX_LENGTH } from '../../config/constants';
import { applySchemaErrors } from '../../lib/applySchemaErrors';
import { getAuthErrorMessage } from '@/shared/lib/getAuthErrorMessage';

export function LoginForm() {
	const { t, i18n } = useTranslation();
	const {
		control,
		register,
		handleSubmit,
		setError,
		clearErrors,
		formState: { errors },
		reset,
	} = useForm<LoginFormValues>({
		defaultValues: {
			login: '',
			password: '',
		},
	});

	const navigate = useNavigate();

	const { mutate, isPending, error } = useLoginMutation();

	const onSubmit: SubmitHandler<LoginFormValues> = (formData) => {
		clearErrors();
		const parsed = loginSchema.safeParse(formData);
		if (!parsed.success) {
			applySchemaErrors(parsed.error.issues, setError, ['login', 'password']);
			return;
		}
		mutate(formData, {
			onSuccess: () => {
				reset();
				toast.success(
					<div className="flex flex-col gap-1 py-0.5 pr-1">
						<span className="text-[0.9375rem] font-semibold leading-tight">{t('auth.login.toastTitle')}</span>
						<span className="text-xs font-normal leading-snug opacity-90">{t('auth.login.toastSubtitle')}</span>
					</div>,
					{ autoClose: 3200 },
				);
				void navigate({ to: ROUTES.chats });
			},
		});
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className={`mx-auto flex w-full max-w-[400px] min-w-0 flex-col justify-center gap-5 rounded-2xl border border-transparent bg-white/95 px-4 py-5 shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] dark:border-slate-700/60 dark:bg-slate-900/95 dark:text-slate-100 sm:px-7 ${
				isPending ? 'pointer-events-none opacity-70' : ''
			}`}
		>
			<p className="text-center text-2xl font-extrabold">{t('auth.login.title')}</p>

			<div className="mt-3">
				<Controller
					control={control}
					name="login"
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
					<span className="text-red-500 text-sm">{t(errors.login.message ?? 'auth.login.validation.loginRequired')}</span>
				)}
			</div>

			<div className="mt-0.5">
				<input
					type="password"
					{...register('password')}
					placeholder={t('auth.login.passwordPlaceholder')}
					className="input_border"
					autoComplete="current-password"
					maxLength={AUTH_PASSWORD_MAX_LENGTH}
					disabled={isPending}
				/>
				{errors.password && (
					<span className="text-red-500 text-sm">{t(errors.password.message ?? 'auth.login.validation.passwordRequired')}</span>
				)}
			</div>

			<div className="flex items-center justify-center mt-4">
				<Button variant="primary" size="auth" isLoading={isPending}>
					{t('auth.login.submit')}
				</Button>
			</div>

			{error && (
				<p className="text-red-500 text-sm text-center" role="alert">
					{getAuthErrorMessage(error, t, i18n.language)}
				</p>
			)}

			<div className="mt-1 flex justify-between text-sm text-blue-600 dark:text-blue-400">
				<Link to={ROUTES.register} className="hover:underline">
					{t('auth.login.noAccount')}
				</Link>
				<span className="cursor-pointer hover:underline">{t('auth.login.qrLogin')}</span>
			</div>
		</form>
	);
}
