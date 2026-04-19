import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { z } from 'zod';

export function applySchemaErrors<TFormValues extends FieldValues>(
	issues: z.ZodIssue[],
	setError: UseFormSetError<TFormValues>,
	allowedFields: readonly Path<TFormValues>[],
): void {
	for (const issue of issues) {
		const field = issue.path[0] as Path<TFormValues>;
		if (allowedFields.includes(field)) {
			setError(field, { type: 'manual', message: issue.message });
		}
	}
}
