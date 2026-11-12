import { z } from 'zod';

/** Endereço devolvido pela API. */
export const addressSchema = z.object({
    zipCode: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string().nullable(),
    neighborhood: z.string(),
    city: z.string(),
    state: z.string(),
});

const requiredText = (max: number) =>
    z.string().trim().min(1, 'Obrigatório').max(max, `Máximo de ${max} caracteres`);

/** Endereço digitado no formulário, com todos os campos validados e o complemento vazio como `null`. */
export const addressInputSchema = z.object({
    zipCode: requiredText(10),
    street: requiredText(255),
    number: requiredText(50),
    complement: z
        .string()
        .trim()
        .max(255)
        .optional()
        .transform(value => (value ? value : null)),
    neighborhood: requiredText(255),
    city: requiredText(255),
    state: z.string().trim().length(2, 'Use a sigla da UF'),
});
