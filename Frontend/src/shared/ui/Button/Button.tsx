import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	isLoading?: boolean;
	children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
	primary: 'bg-[#2044EE] text-white hover:bg-[#4361EE] font-bold',
	secondary: 'bg-gray-200 text-black hover:bg-gray-300 font-bold',
};

export function Button({
	variant = 'primary',
	isLoading = false,
	children,
	disabled,
	...rest
}: ButtonProps) {
	return (
		<button
			className={`inline-flex w-[350px] cursor-pointer items-center justify-center rounded-[10px] py-2.5 font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]}`}
			disabled={isLoading || disabled}
			{...rest}
		>
			{isLoading ? 'Загрузка...' : children}
		</button>
	);
}
