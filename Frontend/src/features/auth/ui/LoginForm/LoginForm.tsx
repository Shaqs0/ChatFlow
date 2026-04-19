import { Link, useNavigate } from '@tanstack/react-router';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../../shared/ui/Button/Button';
import { PhoneInput } from '@/shared/ui/PhoneInput/PhoneInput';
import { useLoginMutation } from '../../model/useLoginMutation';
import { ROUTES } from '../../../../shared/config/routes';
import { loginSchema, type LoginFormValues } from '../../model/authSchemas';
import { AUTH_PASSWORD_MAX_LENGTH } from '../../config/constants';
import { applySchemaErrors } from '../../lib/applySchemaErrors';

export function LoginForm() {
	const { t } = useTranslation();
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

	const { mutate, isPending, isSuccess, error } = useLoginMutation();

	const onSubmit: SubmitHandler<LoginFormValues> = (formData) => {
		clearErrors();
		const parsed = loginSchema.safeParse(formData);
		if (!parsed.success) {
			applySchemaErrors(parsed.error.issues, setError, ['login', 'password']);
			return;
		}
		mutate(formData, {
			onSuccess: () => reset(),
		});
		setTimeout(() => navigate({ to: ROUTES.chats }), 1500);
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			className={`flex flex-col justify-center gap-5 w-[400px] rounded-2xl shadow-[0_0_19.7px_0_rgba(0,0,0,0.25)] px-7 py-5 ${
				isPending ? 'opacity-70 pointer-events-none' : ''
			}`}
		>
			<p className="text-2xl font-extrabold text-center">{t('auth.login.title')}</p>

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

			{isSuccess && (
				<p className="font-semibold text-sm text-center">
					{t('auth.login.success')}
				</p>
			)}

			{error instanceof Error && (
				<p className="text-red-500 text-sm text-center">
					❌ {error.message}
				</p>
			)}

			<div className="flex justify-between text-sm text-blue-600 mt-1">
				<Link to={ROUTES.register} className="hover:underline">
					{t('auth.login.noAccount')}
				</Link>
				<span className="cursor-pointer hover:underline">{t('auth.login.qrLogin')}</span>
			</div>
		</form>
	);
}
