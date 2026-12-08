import { z } from 'zod';
import { pageSchema } from './page';

const NOTIFICATION_TYPES = [
    'INFO',
    'INVITATION_RECEIVED',
    'INVITATION_ACCEPTED',
    'PAYABLE_DUE',
    'PAYABLE_OVERDUE',
    'PAYABLE_CREATED',
    'PAYABLE_PAID',
] as const;
/** Tipos que só aparecem na lista; não são configuráveis em preferências. */
const LISTED_TYPES = [
    ...NOTIFICATION_TYPES,
    'RECEIVABLE_DUE',
    'RECEIVABLE_OVERDUE',
    'RECEIVABLE_CREATED',
    'RECEIVABLE_RECEIVED',
    'SETTLEMENT_PENDING',
    'MOVEMENT_PENDING',
    'CONSENT_REQUEST',
] as const;
const notificationSchema = z.object({
    id: z.uuid(),
    title: z.string(),
    description: z.string(),
    type: z.enum(LISTED_TYPES),
    titleId: z.uuid().nullable(),
    createdAt: z.iso.datetime(),
    readAt: z.iso.datetime().nullable(),
});
export const notificationPageSchema = pageSchema(notificationSchema).extend({
    unreadCount: z.number().int().nonnegative(),
});
export type UserNotification = z.infer<typeof notificationSchema>;
export type NotificationPage = z.infer<typeof notificationPageSchema>;

const notificationPreferenceSchema = z.strictObject({
    type: z.enum(NOTIFICATION_TYPES),
    inApp: z.boolean(),
    email: z.boolean(),
    whatsapp: z.boolean(),
});
export const notificationPreferencesSchema = z
    .array(notificationPreferenceSchema)
    .length(NOTIFICATION_TYPES.length)
    .refine(rows => new Set(rows.map(row => row.type)).size === NOTIFICATION_TYPES.length);
export type NotificationPreference = z.infer<typeof notificationPreferenceSchema>;
