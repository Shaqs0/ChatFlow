import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'ghostDanger';
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'auth';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	size?: Size;
	fullWidth?: boolean;
	isLoading?: boolean;
	loadingText?: string;
	children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
	primary: 'bg-brand-primary text-white hover:bg-brand-primary-hover',
	secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
	danger: 'bg-brand-danger text-white hover:bg-brand-danger-hover',
	ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-700/85',
	ghostDanger:
		'bg-transparent text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/55 dark:hover:text-red-300',
};

const sizeClasses: Record<Size, string> = {
	sm: 'rounded px-3 py-1 text-sm',
	md: 'rounded-md px-3 py-2 text-sm',
	lg: 'rounded-lg px-4 py-2.5 text-base',
	icon: 'h-10 w-10 rounded-full p-0',
	auth: 'w-full max-w-[400px] rounded-[10px] py-2.5 text-base sm:w-[350px]',
};

export function Button({
	variant = 'primary',
	size = 'md',
	fullWidth = false,
	isLoading = false,
	loadingText,
	children,
	disabled,
	className = '',
	...rest
}: ButtonProps) {
	const { t } = useTranslation();
	const computedLoadingText = loadingText ?? t('common.loading');

	return (
		<button
			className={`inline-flex cursor-pointer items-center justify-center font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${fullWidth ? 'w-full' : ''} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
			disabled={isLoading || disabled}
			{...rest}
		>
			{isLoading ? computedLoadingText : children}
		</button>
	);
}
