import getUnicodeFlagIcon from 'country-flag-icons/unicode';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Country } from 'react-phone-number-input';

export type PhoneCountrySelectOption = {
	value?: string;
	label: string;
	divider?: boolean;
};

type IconProps = {
	country?: Country;
	label: string;
	aspectRatio?: number;
	'aria-hidden'?: boolean;
};

type Props = {
	value?: Country;
	options: PhoneCountrySelectOption[];
	onChange: (country: Country | undefined) => void;
	onFocus?: React.FocusEventHandler<HTMLButtonElement>;
	onBlur?: React.FocusEventHandler<HTMLButtonElement>;
	disabled?: boolean;
	readOnly?: boolean;
	iconComponent: React.ComponentType<IconProps>;
	className?: string;
	'aria-label'?: string;
	unicodeFlags?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'onFocus' | 'onBlur'>;

function isSameOptionValue(value1: string | undefined, value2: Country | undefined): boolean {
	if (value1 === undefined || value1 === null) {
		return value2 === undefined || value2 === null;
	}
	return value1 === value2;
}

function getSelectedOption(options: PhoneCountrySelectOption[], country?: Country) {
	for (const option of options) {
		if (!option.divider && isSameOptionValue(option.value, country)) {
			return option;
		}
	}
}

export function PhoneCountrySelect({
	value,
	onChange,
	options,
	disabled,
	readOnly,
	onFocus,
	onBlur,
	iconComponent: Icon,
	className,
	'aria-label': ariaLabel,
	unicodeFlags,
	...rest
}: Props) {
	const listId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const selectedOption = useMemo(() => getSelectedOption(options, value), [options, value]);
	const isDisabled = Boolean(disabled || readOnly);

	const pick = useCallback(
		(option: PhoneCountrySelectOption) => {
			if (option.divider) return;
			const next =
				option.value === undefined || option.value === null || option.value === 'ZZ'
					? undefined
					: (option.value as Country);
			onChange(next);
			setOpen(false);
		},
		[onChange],
	);

	useEffect(() => {
		if (!open) return;
		const onDoc = (e: MouseEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener('mousedown', onDoc);
		return () => document.removeEventListener('mousedown', onDoc);
	}, [open]);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				setOpen(false);
			}
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, [open]);

	const onTriggerBlur = (e: React.FocusEvent<HTMLButtonElement>) => {
		const next = e.relatedTarget as Node | null;
		if (rootRef.current?.contains(next)) return;
		setOpen(false);
		onBlur?.(e);
	};

	const triggerClass = ['PhoneInputCountrySelect', className].filter(Boolean).join(' ');

	return (
		<div ref={rootRef} className="PhoneInputCountry">
			<button
				type="button"
				{...rest}
				className={triggerClass}
				disabled={isDisabled}
				aria-label={ariaLabel}
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={open ? listId : undefined}
				onFocus={onFocus}
				onBlur={onTriggerBlur}
				onClick={() => {
					if (isDisabled) return;
					setOpen((o) => !o);
				}}
				onKeyDown={(e) => {
					if (isDisabled) return;
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						setOpen((o) => !o);
					}
					if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
						e.preventDefault();
						setOpen(true);
					}
				}}
			/>
			{selectedOption &&
				(unicodeFlags && value ? (
					<div className="PhoneInputCountryIconUnicode">{getUnicodeFlagIcon(value)}</div>
				) : (
					<Icon aria-hidden country={value} label={selectedOption.label} aspectRatio={unicodeFlags ? 1 : undefined} />
				))}
			<div className="PhoneInputCountrySelectArrow" aria-hidden />
			{open && (
				<ul
					id={listId}
					role="listbox"
					tabIndex={-1}
					className="absolute left-0 top-full z-200 mt-1 max-h-60 min-w-[min(100%,17.5rem)] w-max max-w-[min(calc(100vw-1.5rem),22rem)] overflow-y-auto rounded-md border border-slate-200/90 bg-white py-1 shadow-lg dark:border-slate-600/60 dark:bg-slate-900 dark:shadow-black/50"
					onMouseDown={(e) => e.preventDefault()}
				>
					{options.map((option, idx) =>
						option.divider ? (
							<li
								key={`divider-${idx}`}
								role="presentation"
								className="pointer-events-none mx-2 my-1.5 h-px bg-slate-200 dark:bg-slate-600"
							/>
						) : (
							<li key={`${option.value ?? 'ZZ'}-${idx}`} role="presentation">
								<button
									type="button"
									role="option"
									aria-selected={isSameOptionValue(option.value, value)}
									className={[
										'w-full px-3 py-2 text-left text-sm cursor-pointer text-slate-800 outline-none transition-colors hover:bg-slate-100',
										'focus-visible:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800',
										isSameOptionValue(option.value, value)
											? 'bg-slate-100 font-medium dark:bg-slate-800'
											: '',
									]
										.filter(Boolean)
										.join(' ')}
									onClick={() => pick(option)}
								>
									{option.label}
								</button>
							</li>
						),
					)}
				</ul>
			)}
		</div>
	);
}
