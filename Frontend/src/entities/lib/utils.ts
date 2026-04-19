// Type utilities
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Function utilities
export const noop = () => {};
export const identity = <T>(x: T): T => x;

// Object utilities
export const pick = <T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> => {
	const result = {} as Pick<T, K>;
	keys.forEach(key => {
		result[key] = obj[key];
	});
	return result;
};

export const omit = <T, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> => {
	const result = { ...obj };
	keys.forEach(key => {
		delete result[key];
	});
	return result;
};

// Array utilities
export const unique = <T>(array: T[]): T[] => [...new Set(array)];
export const groupBy = <T, K extends string | number>(
	array: T[],
	key: (item: T) => K
): Record<K, T[]> => {
	return array.reduce((groups, item) => {
		const groupKey = key(item);
		groups[groupKey] = groups[groupKey] || [];
		groups[groupKey].push(item);
		return groups;
	}, {} as Record<K, T[]>);
};

// String utilities
export const capitalize = (str: string): string => 
	str.charAt(0).toUpperCase() + str.slice(1);

export const truncate = (str: string, length: number): string =>
	str.length > length ? `${str.slice(0, length)}...` : str;

// Date utilities
export const formatTime = (date: string | Date): string => {
	const d = new Date(date);
	return `${d.getHours().toString().padStart(2, '0')}:${d
		.getMinutes()
		.toString()
		.padStart(2, '0')}`;
};

export const formatDate = (date: string | Date): string => {
	const d = new Date(date);
	return d.toLocaleDateString('ru-RU');
};

export const isToday = (date: string | Date): boolean => {
	const today = new Date();
	const d = new Date(date);
	return (
		d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
	);
};

// Validation utilities
export const isValidEmail = (email: string): boolean => {
	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	return emailRegex.test(email);
};

export const isValidPhone = (phone: string): boolean => {
	const phoneRegex = /^\+?[1-9]\d{1,14}$/;
	return phoneRegex.test(phone.replace(/\s/g, ''));
};

// Error handling utilities
export const isError = (error: unknown): error is Error => {
	return error instanceof Error;
};

export const getErrorMessage = (error: unknown): string => {
	if (isError(error)) {
		return error.message;
	}
	if (typeof error === 'string') {
		return error;
	}
	return 'Неизвестная ошибка';
};

// Async utilities
export const sleep = (ms: number): Promise<void> => 
	new Promise(resolve => setTimeout(resolve, ms));

export const retry = async <T>(
	fn: () => Promise<T>,
	retries: number = 3,
	delay: number = 1000
): Promise<T> => {
	try {
		return await fn();
	} catch (error) {
		if (retries > 0) {
			await sleep(delay);
			return retry(fn, retries - 1, delay);
		}
		throw error;
	}
};
