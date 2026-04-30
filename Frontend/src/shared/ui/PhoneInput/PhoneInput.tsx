import PhoneInputCore from 'react-phone-number-input';
import type { Country, Value } from 'react-phone-number-input';
import { useMemo, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import metadata from 'libphonenumber-js/metadata.full.json';
import 'react-phone-number-input/style.css';
import { PhoneCountrySelect } from './PhoneCountrySelect';

type PhoneInputProps = {
	value?: string;
	defaultCountry?: Country;
	onChange: (value?: string) => void;
	disabled?: boolean;
	placeholder?: string;
	error?: boolean;
};

function getDigits(value: string): string {
	return value.replace(/\D/g, '');
}

function isDigitInput(data: string): boolean {
	return /^\d+$/.test(data);
}

function getSelectedDigitsCount(input: HTMLInputElement): number {
	const { selectionStart, selectionEnd, value } = input;
	if (selectionStart == null || selectionEnd == null || selectionStart === selectionEnd) {
		return 0;
	}
	return getDigits(value.slice(selectionStart, selectionEnd)).length;
}

function getMaxDigitsForCountry(country: Country): number {
	const countries = (metadata as { countries?: Record<string, unknown[]> }).countries;
	const entry = countries?.[country];
	if (!entry) return 15;

	const callingCode = String(entry[0] ?? '');
	const possibleNationalLengths = entry[3];
	const maxNationalLength = Array.isArray(possibleNationalLengths)
		? Math.max(...possibleNationalLengths.map((len) => Number(len)).filter((len) => Number.isFinite(len)))
		: 15;

	if (!Number.isFinite(maxNationalLength)) return 15;
	return callingCode.length + maxNationalLength;
}

export function PhoneInput({
	value,
	defaultCountry = 'RU',
	onChange,
	disabled = false,
	placeholder,
	error = false,
}: PhoneInputProps) {
	const [country, setCountry] = useState<Country>(defaultCountry);
	const maxDigits = useMemo(() => getMaxDigitsForCountry(country), [country]);
	const currentDigitsCount = getDigits(value ?? '').length;
	const phoneInputClassName = [
		'input_border',
		'auth-phone-input',
		disabled ? 'auth-phone-input--disabled' : '',
		error ? 'auth-phone-input--error' : '',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<PhoneInputCore
			international
			defaultCountry={defaultCountry}
			countryCallingCodeEditable={false}
			value={value as Value | undefined}
			onCountryChange={(nextCountry) => {
				if (nextCountry) setCountry(nextCountry);
			}}
			onChange={(next) => {
				if (!next) {
					onChange(next);
					return;
				}

				if (getDigits(next).length > maxDigits) {
					return;
				}

				onChange(next);
			}}
			disabled={disabled}
			placeholder={placeholder}
			smartCaret={false}
			className={phoneInputClassName}
			countrySelectComponent={PhoneCountrySelect}
			numberInputProps={{
				className: 'auth-phone-input__number',
				autoComplete: 'tel',
				maxLength: maxDigits + 4,
				onBeforeInput: (event: FormEvent<HTMLInputElement>) => {
					const nativeEvent = event.nativeEvent as InputEvent;
					if (!nativeEvent.data || !isDigitInput(nativeEvent.data)) return;
					const selectedDigitsCount = getSelectedDigitsCount(event.currentTarget);
					if (
						currentDigitsCount - selectedDigitsCount + nativeEvent.data.length > maxDigits
					) {
						event.preventDefault();
					}
				},
				onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
					const allowedKeys = new Set([
						'Backspace',
						'Delete',
						'ArrowLeft',
						'ArrowRight',
						'ArrowUp',
						'ArrowDown',
						'Home',
						'End',
						'Tab',
					]);
					if (allowedKeys.has(event.key) || event.ctrlKey || event.metaKey) return;
					const selectedDigitsCount = getSelectedDigitsCount(event.currentTarget);
					if (
						/^\d$/.test(event.key) &&
						currentDigitsCount - selectedDigitsCount >= maxDigits
					) {
						event.preventDefault();
					}
				},
				onPaste: (event: ClipboardEvent<HTMLInputElement>) => {
					const pastedDigits = getDigits(event.clipboardData.getData('text'));
					if (!pastedDigits) return;
					const selectedDigitsCount = getSelectedDigitsCount(event.currentTarget);
					if (
						currentDigitsCount - selectedDigitsCount + pastedDigits.length > maxDigits
					) {
						event.preventDefault();
					}
				},
			}}
			countrySelectProps={{
				className: 'auth-phone-input__select',
				disabled,
				'aria-label': 'Country code',
			}}
		/>
	);
}

