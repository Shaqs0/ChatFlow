import { z } from 'zod';

export const createGroupFormSchema = z.object({
	title: z.string().min(1).max(200),
	chatType: z.enum(['Pri', 'Pub']),
	personIds: z.array(z.string()).max(200),
});

export type CreateGroupFormValues = z.infer<typeof createGroupFormSchema>;
