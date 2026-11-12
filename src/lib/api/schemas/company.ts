import { z } from 'zod';
import { addressInputSchema, addressSchema } from './address';
import { pageSchema } from './page';

export const companySchema = z.object({
    id: z.string(),
    name: z.string(),
    socialReason: z.string(),
    cnpj: z.string(),
    openingDate: z.string(),
    cnae: z.string(),
    taxRegime: z.string(),
    email: z.string(),
    phone: z.string(),
    logoUrl: z.string().nullable(),
    isActive: z.boolean(),
    address: addressSchema,
    createdAt: z.string(),
});

export type Company = z.infer<typeof companySchema>;

export const companyPageSchema = pageSchema(companySchema);

const text = (max = 255) =>
    z.string().trim().min(1, 'Obrigatório').max(max, `Máximo de ${max} caracteres`);

/** Corpo de criação e edição da empresa, igual ao validado pela api-kontal. */
export const companyInputSchema = z.object({
    name: text(),
    socialReason: text(),
    cnpj: text(20),
    openingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida'),
    cnae: text(),
    taxRegime: text(),
    email: z.email('E-mail inválido').max(255),
    phone: text(20),
    address: addressInputSchema,
});
