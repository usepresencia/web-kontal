import { z } from 'zod';

export const meSchema = z.object({
    id: z.string(),
    firebaseUid: z.string(),
    email: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable().default(null),
    phone: z.string().nullable().default(null),
    isPlatformUser: z.boolean(),
    platformRole: z.string().nullable(),
});

export type Me = z.infer<typeof meSchema>;

export const profileInputSchema = z.strictObject({
    name: z.string().trim().min(1, 'Informe seu nome.').max(100, 'Use até 100 caracteres.'),
    phone: z
        .string()
        .trim()
        .max(30)
        .regex(/^\+?[\d\s().-]*$/, 'Informe um telefone válido.')
        .refine(value => value === '' || /\d/.test(value), 'Informe um telefone válido.')
        .transform(value => value || null)
        .nullable(),
});
