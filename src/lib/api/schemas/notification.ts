import { z } from 'zod';
import { pageSchema } from './page';
export const notificationSchema = z.object({
    id: z.uuid(),
    title: z.string(),
    description: z.string(),
    type: z.enum(['INFO', 'INVITATION_RECEIVED', 'INVITATION_ACCEPTED']),
    createdAt: z.iso.datetime(),
    readAt: z.iso.datetime().nullable(),
});
export const notificationPageSchema = pageSchema(notificationSchema).extend({
    unreadCount: z.number().int().nonnegative(),
});
export type UserNotification = z.infer<typeof notificationSchema>;
export type NotificationPage = z.infer<typeof notificationPageSchema>;
