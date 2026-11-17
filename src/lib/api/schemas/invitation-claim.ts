import { z } from 'zod';

/** Convite aberto pelo link: o que a página mostra antes do aceite. */
export const invitationPreviewSchema = z.object({
    id: z.uuid(),
    companyName: z.string(),
    invitedEmail: z.string(),
    role: z.enum(['OWNER', 'OPERATIONAL', 'ACCOUNTANT']),
    /** NEW: entra pelo link e define a senha; PASSWORD: entra pelo login. */
    account: z.enum(['NEW', 'PASSWORD']),
});
export type InvitationPreview = z.infer<typeof invitationPreviewSchema>;
