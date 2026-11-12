import { z } from 'zod';
export const whatsappConnectionSchema = z.object({
    id: z.uuid(),
    provider: z.enum(['EVOLUTION', 'META']),
    status: z.enum(['PENDING', 'CONNECTED', 'DISCONNECTED', 'ERROR']),
    phoneNumber: z.string().nullable(),
    displayName: z.string().nullable(),
    canSend: z.boolean(),
    blockers: z.array(z.string()),
    qualityRating: z.string().nullable(),
    checkedAt: z.string().nullable(),
    connectedAt: z.string(),
});
export const whatsappConnectionsSchema = z.array(whatsappConnectionSchema);
export const whatsappOptionsSchema = z.object({
    evolutionAvailable: z.boolean(),
    meta: z.object({ appId: z.string(), configId: z.string(), version: z.string() }).nullable(),
});
const qrImageSchema = z
    .string()
    .max(500000)
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/);
export const whatsappQrSchema = z.union([
    z.object({
        connectionId: z.uuid(),
        qrCodeBase64: z.null(),
        connection: whatsappConnectionSchema,
    }),
    z.object({
        connectionId: z.uuid(),
        qrCodeBase64: qrImageSchema,
    }),
]);
export const whatsappAuthorizationSchema = z.object({
    connectionId: z.uuid(),
    state: z.string().regex(/^[a-f0-9]{64}$/),
});
export const metaConnectionInputSchema = whatsappAuthorizationSchema.extend({
    code: z.string().min(1).max(4096),
    phoneNumberId: z.string().regex(/^\d{5,30}$/),
    wabaId: z.string().regex(/^\d{5,30}$/),
});
export type WhatsAppConnection = z.infer<typeof whatsappConnectionSchema>;
export type WhatsAppOptions = z.infer<typeof whatsappOptionsSchema>;
export type MetaConnectionInput = z.infer<typeof metaConnectionInputSchema>;
