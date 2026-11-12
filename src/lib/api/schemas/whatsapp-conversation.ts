import { z } from 'zod';

const conversationMessageSchema = z.object({
    id: z.string(),
    direction: z.enum(['INBOUND', 'OUTBOUND']),
    kind: z.enum(['TEXT', 'TEMPLATE', 'OTHER']),
    body: z.string(),
    sentAt: z.string(),
});

export const whatsappConversationSchema = z.object({
    connectionId: z.uuid(),
    provider: z.enum(['EVOLUTION', 'META']),
    phone: z.string(),
    window: z.object({ open: z.boolean(), expiresAt: z.string().nullable() }),
    canSendText: z.boolean(),
    messages: z.array(conversationMessageSchema),
});

export const conversationPhoneSchema = z
    .string()
    .trim()
    .regex(/^\+?[\d\s().-]{8,20}$/);

export const sendTextInputSchema = z.strictObject({
    connectionId: z.uuid(),
    phone: conversationPhoneSchema,
    text: z.string().trim().min(1).max(1000),
});

export const sendTemplateInputSchema = z.strictObject({
    connectionId: z.uuid(),
    phone: conversationPhoneSchema,
    templateId: z.string().min(1).max(250),
    parameters: z.array(z.string().max(1024)).max(20),
});

export type WhatsAppConversation = z.infer<typeof whatsappConversationSchema>;
export type ConversationMessage = z.infer<typeof conversationMessageSchema>;
