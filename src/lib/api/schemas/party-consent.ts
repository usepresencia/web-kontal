import { z } from 'zod';

const consentViewSchema = z.object({
    status: z.enum(['UNKNOWN', 'PENDING', 'ACCEPTED', 'REFUSED', 'OPTED_OUT']),
    source: z.enum(['BUTTON', 'LINK', 'OWNER', 'SYSTEM']),
    changedAt: z.iso.datetime().nullable(),
});
export const partyConsentSchema = z.object({
    email: consentViewSchema,
    whatsapp: consentViewSchema,
});

export type ConsentView = z.infer<typeof consentViewSchema>;
export type PartyConsent = z.infer<typeof partyConsentSchema>;
