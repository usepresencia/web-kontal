import { z } from 'zod';
import { pageSchema } from './page';

const channelSchema = z.enum(['EMAIL', 'WHATSAPP']);

export const inviteInputSchema = z
    .object({
        deliveryChannels: z
            .array(channelSchema)
            .min(1, 'Escolha ao menos um método de envio.')
            .max(2)
            .default(['EMAIL']),
        name: z.string().trim().max(100).optional(),
        email: z.email().max(255),
        phone: z
            .string()
            .trim()
            .max(30)
            .optional()
            .transform(value => value || undefined),
        role: z.enum(['OWNER', 'OPERATIONAL', 'ACCOUNTANT', 'SUPPORT']),
    })
    .superRefine((input, ctx) => {
        if (input.deliveryChannels.includes('WHATSAPP')) {
            const digits = (input.phone ?? '').replace(/\D/g, '');
            if (digits.length < 10 || digits.length > 13)
                ctx.addIssue({
                    code: 'custom',
                    path: ['phone'],
                    message: 'Informe um WhatsApp válido para enviar o convite.',
                });
        }
    })
    .transform(input =>
        input.deliveryChannels.includes('WHATSAPP') ? input : { ...input, phone: undefined },
    );

const companyUserSchema = z.object({
    deliveryChannels: z.array(channelSchema).nullable().optional(),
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
    deliveryStatus: z.enum(['PENDING', 'SENT', 'FAILED']),
});
export const myInvitationsSchema = z.array(
    z.object({ id: z.uuid(), companyName: z.string(), role: z.string(), expiresAt: z.string() }),
);
export type MyInvitation = z.infer<typeof myInvitationsSchema>[number];

/** Situação do template escolhido para os convites por WhatsApp. */
export const invitationTemplateStatusSchema = z.object({
    state: z.enum(['NO_CONNECTION', 'NO_TEMPLATE', 'READY', 'INVALID']),
    provider: z.enum(['EVOLUTION', 'META']).nullable(),
    templateName: z.string().optional(),
    canSend: z.boolean(),
});
export type InvitationTemplateStatus = z.infer<typeof invitationTemplateStatusSchema>;
