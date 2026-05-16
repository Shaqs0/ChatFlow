import { z } from 'zod';

export const groupVisibilityValues = ['Pri', 'Pub'] as const;

export const createGroupFormSchema = z.object({
	title: z.string().min(1).max(200),
	chatType: z.enum(groupVisibilityValues),
	personIds: z.array(z.string()).max(200),
});

export type CreateGroupFormValues = z.infer<typeof createGroupFormSchema>;
