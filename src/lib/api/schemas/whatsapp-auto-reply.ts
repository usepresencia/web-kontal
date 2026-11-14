import { z } from 'zod';

export const autoReplyKindSchema = z.enum(['ACCEPTED', 'REFUSED']);
export const autoReplySchema = z.object({
    kind: autoReplyKindSchema,
    text: z.string(),
    button: z.string(),
});
export const autoRepliesSchema = z.array(autoReplySchema);

export type AutoReplyKind = z.infer<typeof autoReplyKindSchema>;
export type AutoReply = z.infer<typeof autoReplySchema>;
