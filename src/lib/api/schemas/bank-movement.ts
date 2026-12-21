import { z } from 'zod';

export const pendingReasonSchema = z.enum([
    'UNSUPPORTED_KIND',
    'PAYER_UNKNOWN',
    'NO_MATCH',
    'AMBIGUOUS',
    'PERIOD_CLOSED',
    'SETTLEMENT_BLOCKED',
    'NO_DEFAULT_PRESET',
    'FEE_ACCOUNT_MISSING',
    'TRANSFER_ACCOUNT_NEEDED',
    'REFUND',
]);
export type PendingReason = z.infer<typeof pendingReasonSchema>;

/** Meio de pagamento aceito nas decisões do dono. */
export const movementPaymentMethodSchema = z.enum(['CASH', 'DEBIT', 'CREDIT', 'PIX', 'BOLETO']);
export type MovementPaymentMethod = z.infer<typeof movementPaymentMethodSchema>;

const suggestionsSchema = z.object({
    titles: z.array(
        z.object({
            id: z.uuid(),
            description: z.string(),
            /** Saldo em aberto, em reais ("150.00"). */
            remaining: z.string(),
            /** Vencimento em `AAAA-MM-DD`. */
            expirationDate: z.string(),
        }),
    ),
    presets: z.array(z.object({ id: z.uuid(), name: z.string(), usedByPayer: z.boolean() })),
    accounts: z.array(z.object({ id: z.uuid(), name: z.string(), code: z.string() })),
});

/** Movimentação do banco pendente de decisão do dono. */
export const bankMovementsSchema = z.array(
    z.object({
        id: z.uuid(),
        /** Banco de origem, como `ASAAS`; ausente enquanto a api não o informar. */
        provider: z.string().optional(),
        occurredAt: z.iso.datetime(),
        /** Valor em reais ("150.00"). */
        amount: z.string(),
        direction: z.enum(['IN', 'OUT']),
        kind: z.enum(['PAYMENT', 'TRANSFER', 'FEE', 'REFUND', 'OTHER']),
        method: movementPaymentMethodSchema.nullable(),
        counterparty: z.object({ name: z.string().nullable(), document: z.string().nullable() }),
        description: z.string(),
        pendingReason: pendingReasonSchema.nullable(),
        suggestions: suggestionsSchema.nullable(),
    }),
);
export type BankMovement = z.infer<typeof bankMovementsSchema>[number];
