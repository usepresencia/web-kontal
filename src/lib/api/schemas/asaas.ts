import { z } from 'zod';

export const asaasMethodSchema = z.enum(['PIX', 'BOLETO', 'CREDIT_CARD']);
export type AsaasMethod = z.infer<typeof asaasMethodSchema>;

export const asaasIntegrationSchema = z.object({
    id: z.uuid(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
    apiKeyLast4: z.string(),
    methods: z.array(asaasMethodSchema),
    chargeByDefault: z.boolean(),
    cashAccountId: z.uuid(),
    /** Conta de despesa das tarifas do banco; nula enquanto não configurada. */
    feeAccountId: z.uuid().nullable(),
    status: z.enum(['CONNECTED', 'ERROR', 'DISCONNECTED']),
    webhookStatus: z.enum(['OK', 'MANUAL', 'ERROR']),
    /** Asaas simulado pela API (somente desenvolvimento). */
    simulated: z.boolean(),
    /** URL e token para colar no painel do Asaas; só vem logo depois de conectar com webhook manual. */
    webhook: z.object({ url: z.string(), token: z.string() }).optional(),
});
export type AsaasIntegration = z.infer<typeof asaasIntegrationSchema>;
export const asaasIntegrationResponseSchema = z.object({
    integration: asaasIntegrationSchema.nullable(),
});

export const chargeOptionsSchema = z.object({
    enabled: z.boolean(),
    methods: z.array(asaasMethodSchema),
    chargeByDefault: z.boolean(),
});
export type ChargeOptions = z.infer<typeof chargeOptionsSchema>;
export const NO_CHARGE_OPTIONS: ChargeOptions = {
    enabled: false,
    methods: [],
    chargeByDefault: false,
};

export const presetReadinessSchema = z.array(
    z.object({
        presetId: z.uuid(),
        name: z.string(),
        missingRoles: z.array(z.string()),
    }),
);
export type PresetReadiness = z.infer<typeof presetReadinessSchema>[number];

const pendingReasonSchema = z.enum(['MISSING_ROLE', 'PERIOD_CLOSED', 'TITLE_NOT_OPEN', 'OTHER']);
export const pendingSettlementsSchema = z.array(
    z.object({
        id: z.uuid(),
        titleId: z.uuid(),
        titleDescription: z.string(),
        presetId: z.uuid(),
        presetName: z.string().nullable(),
        reason: pendingReasonSchema,
        missingRole: z.string().nullable(),
        message: z.string(),
        amount: z.string(),
        createdAt: z.iso.datetime(),
    }),
);
export type PendingSettlement = z.infer<typeof pendingSettlementsSchema>[number];

export const pendingOptionsSchema = z.object({
    id: z.uuid(),
    role: z.string(),
    presetId: z.uuid(),
    presetName: z.string(),
    copiedFrom: z
        .object({ presetId: z.uuid(), presetName: z.string(), accountId: z.uuid() })
        .nullable(),
    candidates: z.array(
        z.object({
            accountId: z.uuid(),
            name: z.string(),
            code: z.string(),
            score: z.number(),
        }),
    ),
    canCreateDefault: z.boolean(),
});
export type PendingOptions = z.infer<typeof pendingOptionsSchema>;

export const pendingResolveResultSchema = z.object({
    settled: z.number().int().nonnegative(),
    stillPending: z.number().int().nonnegative(),
});

export const chargeSchema = z.object({
    id: z.uuid(),
    titleId: z.uuid(),
    status: z.enum(['PENDING', 'CONFIRMED', 'RECEIVED', 'OVERDUE', 'CANCELLED']),
    methods: z.array(asaasMethodSchema),
    billingType: asaasMethodSchema.nullable(),
    amount: z.string(),
    link: z.string(),
    outdated: z.boolean(),
    lastError: z.string().nullable(),
});
export type Charge = z.infer<typeof chargeSchema>;
export const chargeResponseSchema = z.object({ charge: chargeSchema.nullable() });

export const payLinkSchema = z.object({
    state: z.enum(['READY', 'CHOOSE', 'PAID', 'CANCELLED', 'UNAVAILABLE']),
    companyName: z.string().optional(),
    description: z.string().optional(),
    amount: z.string().optional(),
    dueDate: z.string().optional(),
    methods: z.array(asaasMethodSchema).optional(),
    url: z.string().optional(),
});
export type PayLink = z.infer<typeof payLinkSchema>;
export const payChoiceSchema = z.object({ url: z.string() });
