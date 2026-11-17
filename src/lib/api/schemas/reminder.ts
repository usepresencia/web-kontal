import { z } from 'zod';
import { pageSchema } from './page';

export const reminderKindSchema = z.enum(['PAYABLE', 'RECEIVABLE']);
export const reminderTimingSchema = z.enum(['BEFORE', 'ON_DUE', 'AFTER']);
export const reminderDeliveryStatusSchema = z.enum([
    'SENT',
    'SCHEDULED',
    'CANCELLED',
    'NO_CHANNEL',
    'FAILED',
]);

export const reminderRuleSchema = z.object({
    id: z.uuid(),
    kind: reminderKindSchema,
    timing: reminderTimingSchema,
    days: z.number().int().min(0).max(30),
    isActive: z.boolean(),
    templateId: z.string().nullable(),
});
export const reminderRulesSchema = z.array(reminderRuleSchema);

export const reminderTemplateSchema = z.object({
    id: z.string(),
    name: z.string(),
    bodyText: z.string(),
    /** Campos que o template pede e que podem faltar neste uso. */
    warnings: z.array(z.string()).optional(),
});
export const reminderTemplatesSchema = z.array(reminderTemplateSchema);

export const eventKindSchema = z.enum(['CREATED', 'SETTLED']);
export const eventRuleSchema = z.object({
    id: z.uuid(),
    kind: reminderKindSchema,
    event: eventKindSchema,
    isActive: z.boolean(),
    templateId: z.string().nullable(),
});
export const eventRulesSchema = z.array(eventRuleSchema);

const reminderDeliverySchema = z.object({
    id: z.uuid(),
    titleDescription: z.string().nullable(),
    /** Tipo de conta, momento e dias: só nos envios de título e lembrete. */
    kind: reminderKindSchema.nullable(),
    timing: reminderTimingSchema.nullable(),
    days: z.number().int().nonnegative().nullable(),
    /** O que foi enviado, como a API o descreve. */
    label: z.string().optional(),
    recipientLabel: z.string(),
    failureReason: z.string().nullable().optional(),
    channel: z.enum(['EMAIL', 'WHATSAPP']),
    status: reminderDeliveryStatusSchema,
    at: z.iso.datetime(),
});
export const reminderDeliveriesPageSchema = pageSchema(reminderDeliverySchema);

export type ReminderKind = z.infer<typeof reminderKindSchema>;
export type ReminderTiming = z.infer<typeof reminderTimingSchema>;
export type ReminderRule = z.infer<typeof reminderRuleSchema>;
export type EventKind = z.infer<typeof eventKindSchema>;
export type EventRule = z.infer<typeof eventRuleSchema>;
export type ReminderTemplate = z.infer<typeof reminderTemplateSchema>;
export type ReminderDelivery = z.infer<typeof reminderDeliverySchema>;
export type ReminderDeliveryStatus = z.infer<typeof reminderDeliveryStatusSchema>;
export type ReminderDeliveriesPage = z.infer<typeof reminderDeliveriesPageSchema>;
