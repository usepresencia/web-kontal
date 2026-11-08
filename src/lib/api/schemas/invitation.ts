import { z } from 'zod';
import { pageSchema } from './page';

export const inviteInputSchema = z.object({
    name: z.string().trim().max(100).optional(),
    email: z.email().max(255),
    role: z.enum(['OWNER', 'OPERATIONAL', 'ACCOUNTANT', 'SUPPORT']),
});
export const companyUserSchema = z.object({
    id: z.uuid(),
    userId: z.string().nullable(),
    name: z.string(),
    email: z.email(),
    role: z.string(),
    status: z.enum(['ACTIVE', 'PENDING', 'EXPIRED', 'REVOKED']),
    deliveryStatus: z.enum(['PENDING', 'SENT', 'FAILED']).nullable(),
});
export const companyUsersPageSchema = pageSchema(companyUserSchema);
export type CompanyUser = z.infer<typeof companyUserSchema>;
export const deliveryResultSchema = z.object({
    id: z.uuid(),
    deliveryStatus: z.enum(['SENT', 'FAILED']),
});
export const myInvitationsSchema = z.array(
    z.object({ id: z.uuid(), companyName: z.string(), role: z.string(), expiresAt: z.string() }),
);
export type MyInvitation = z.infer<typeof myInvitationsSchema>[number];
