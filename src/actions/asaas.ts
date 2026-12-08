'use server';
import { apiFetch, apiFetchAllPages } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import {
    asaasIntegrationResponseSchema,
    asaasIntegrationSchema,
    asaasMethodSchema,
    chargeOptionsSchema,
    chargeResponseSchema,
    chargeSchema,
    NO_CHARGE_OPTIONS,
    pendingOptionsSchema,
    pendingResolveResultSchema,
    pendingSettlementsSchema,
    presetReadinessSchema,
    type AsaasIntegration,
    type Charge,
    type ChargeOptions,
    type PendingOptions,
} from '@/lib/api/schemas/asaas';
import { accountPageSchema } from '@/lib/api/schemas/billing';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type AsaasActionResult<T = undefined> =
    (T extends undefined ? { ok: true } : { ok: true; data: T }) | { ok: false; message: string };

const methods = z.array(asaasMethodSchema).min(1).max(3);
const connectSchema = z.strictObject({
    apiKey: z.string().trim().min(10).max(300),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
    methods,
    chargeByDefault: z.boolean(),
    cashAccountId: z.uuid(),
});
const updateSchema = z
    .strictObject({
        methods: methods.optional(),
        chargeByDefault: z.boolean().optional(),
        cashAccountId: z.uuid().optional(),
        feeAccountId: z.uuid().nullable().optional(),
    })
    .refine(body => Object.keys(body).length > 0);

const INVALID = { ok: false, message: 'Confira os dados da integração.' } as const;
/**
 * Erro da API vira mensagem para a tela, inclusive 502/503 do Asaas; só os erros do próprio Kontal
 * (códigos ASAAS_ e CHARGE_) mostram o texto da API. Qualquer outro erro sobe, para o
 * redirecionamento de sessão do Next não ser engolido.
 */
const failure = (error: unknown, fallback: string) => {
    if (!(error instanceof ApiError)) throw error;
    const ours = error.code.startsWith('ASAAS_') || error.code.startsWith('CHARGE_');
    return { ok: false, message: error.status < 500 || ours ? error.message : fallback } as const;
};

async function saveIntegration(
    path: string,
    init: { method: 'POST' | 'PATCH'; body?: unknown },
): Promise<AsaasActionResult<AsaasIntegration>> {
    try {
        const data = await apiFetch(path, asaasIntegrationSchema, init);
        revalidatePath('/meu-perfil');
        return { ok: true, data };
    } catch (error) {
        return failure(error, 'Não foi possível salvar a integração.');
    }
}

export async function connectAsaasAction(
    input: z.input<typeof connectSchema>,
): Promise<AsaasActionResult<AsaasIntegration>> {
    const parsed = connectSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    return saveIntegration('/company/integrations/asaas', { method: 'POST', body: parsed.data });
}

export async function updateAsaasAction(
    input: z.input<typeof updateSchema>,
): Promise<AsaasActionResult<AsaasIntegration>> {
    const parsed = updateSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    return saveIntegration('/company/integrations/asaas', { method: 'PATCH', body: parsed.data });
}

export async function testAsaasAction(): Promise<AsaasActionResult<AsaasIntegration>> {
    return saveIntegration('/company/integrations/asaas/test', { method: 'POST' });
}

export async function reconnectAsaasWebhookAction(): Promise<AsaasActionResult<AsaasIntegration>> {
    return saveIntegration('/company/integrations/asaas/webhook/reconnect', { method: 'POST' });
}

export async function disconnectAsaasAction(): Promise<AsaasActionResult> {
    try {
        await apiFetch('/company/integrations/asaas', z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return failure(error, 'Não foi possível desconectar o Asaas.');
    }
    revalidatePath('/meu-perfil');
    return { ok: true };
}

/** Contas analíticas de ativo ativas, para escolher a conta que representa o saldo no Asaas. */
export async function loadAsaasAccountOptionsAction(): Promise<{ value: string; label: string }[]> {
    const accounts = await apiFetchAllPages('/billing-accounts', accountPageSchema);
    return accounts
        .filter(
            account =>
                account.accountType === 'ANALYTIC' &&
                account.isActive &&
                account.nature === 'ASSET',
        )
        .map(account => ({ value: account.id, label: `${account.code} ${account.name}` }));
}

/** Contas analíticas de despesa ativas, para escolher a conta das tarifas do banco. */
export async function loadAsaasFeeAccountOptionsAction(): Promise<
    { value: string; label: string }[]
> {
    const accounts = await apiFetchAllPages('/billing-accounts', accountPageSchema);
    return accounts
        .filter(
            account =>
                account.accountType === 'ANALYTIC' &&
                account.isActive &&
                account.nature === 'EXPENSE',
        )
        .map(account => ({ value: account.id, label: `${account.code} ${account.name}` }));
}

export async function loadAsaasReadinessAction() {
    return apiFetch('/company/integrations/asaas/readiness', presetReadinessSchema);
}

export async function loadPendingSettlementsAction() {
    return apiFetch('/company/integrations/asaas/pending', pendingSettlementsSchema);
}

export async function loadAsaasIntegrationAction(): Promise<AsaasIntegration | null> {
    return (await apiFetch('/company/integrations/asaas', asaasIntegrationResponseSchema))
        .integration;
}

export async function loadChargeOptionsAction(): Promise<ChargeOptions> {
    try {
        return await apiFetch('/company/charge-options', chargeOptionsSchema);
    } catch (error) {
        if (error instanceof ApiError) return NO_CHARGE_OPTIONS;
        throw error;
    }
}

export async function loadChargeAction(titleId: string): Promise<Charge | null> {
    if (!z.uuid().safeParse(titleId).success) return null;
    return (await apiFetch(`/titles/${titleId}/charge`, chargeResponseSchema)).charge;
}

export async function createChargeAction(
    titleId: string,
    methodList?: z.input<typeof methods>,
): Promise<AsaasActionResult<Charge>> {
    const parsed = z.object({ id: z.uuid(), methods: methods.optional() }).safeParse({
        id: titleId,
        methods: methodList,
    });
    if (!parsed.success) return INVALID;
    try {
        const data = await apiFetch(`/titles/${parsed.data.id}/charge`, chargeSchema, {
            method: 'POST',
            body: parsed.data.methods ? { methods: parsed.data.methods } : {},
        });
        revalidatePath(`/operacoes/titulos/${titleId}`);
        return { ok: true, data };
    } catch (error) {
        return failure(error, 'Não foi possível gerar a cobrança.');
    }
}

export async function cancelChargeAction(titleId: string): Promise<AsaasActionResult> {
    if (!z.uuid().safeParse(titleId).success) return INVALID;
    try {
        await apiFetch(`/titles/${titleId}/charge`, z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return failure(error, 'Não foi possível cancelar a cobrança.');
    }
    revalidatePath(`/operacoes/titulos/${titleId}`);
    return { ok: true };
}

export async function dismissPendingAction(id: string): Promise<AsaasActionResult> {
    if (!z.uuid().safeParse(id).success) return INVALID;
    try {
        await apiFetch(`/company/integrations/asaas/pending/${id}/dismiss`, z.undefined(), {
            method: 'POST',
        });
    } catch (error) {
        return failure(error, 'Não foi possível dispensar o aviso.');
    }
    revalidatePath('/meu-perfil');
    revalidatePath('/operacoes');
    return { ok: true };
}

export async function retryPendingAction(
    id: string,
): Promise<AsaasActionResult<{ settled: number; stillPending: number }>> {
    if (!z.uuid().safeParse(id).success) return INVALID;
    try {
        const data = await apiFetch(
            `/company/integrations/asaas/pending/${id}/retry`,
            pendingResolveResultSchema,
            { method: 'POST' },
        );
        revalidatePath('/meu-perfil');
        revalidatePath('/operacoes');
        return { ok: true, data };
    } catch (error) {
        return failure(error, 'Não foi possível tentar de novo.');
    }
}

export async function loadPendingOptionsAction(id: string): Promise<PendingOptions | null> {
    if (!z.uuid().safeParse(id).success) return null;
    try {
        return await apiFetch(
            `/company/integrations/asaas/pending/${id}/options`,
            pendingOptionsSchema,
        );
    } catch (error) {
        if (error instanceof ApiError) return null;
        throw error;
    }
}

const resolveSchema = z.strictObject({
    id: z.uuid(),
    action: z.discriminatedUnion('type', [
        z.strictObject({ type: z.literal('LINK'), accountId: z.uuid() }),
        z.strictObject({ type: z.literal('CREATE_DEFAULT') }),
    ]),
    scope: z.enum(['PRESET', 'PLAN']),
});

export async function resolvePendingAction(
    input: z.input<typeof resolveSchema>,
): Promise<AsaasActionResult<{ settled: number; stillPending: number }>> {
    const parsed = resolveSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    try {
        const data = await apiFetch(
            `/company/integrations/asaas/pending/${parsed.data.id}/resolve`,
            pendingResolveResultSchema,
            { method: 'POST', body: { action: parsed.data.action, scope: parsed.data.scope } },
        );
        revalidatePath('/meu-perfil');
        revalidatePath('/operacoes');
        return { ok: true, data };
    } catch (error) {
        return failure(error, 'Não foi possível corrigir a pendência.');
    }
}

export async function simulateAsaasPaymentAction(
    titleId: string,
    input: { interestValue?: number; billingType?: z.input<typeof asaasMethodSchema> },
): Promise<AsaasActionResult<{ status: string; settled: boolean }>> {
    if (process.env.NODE_ENV !== 'development') return INVALID;
    if (!z.uuid().safeParse(titleId).success) return INVALID;
    try {
        const data = await apiFetch(
            `/company/integrations/asaas/dev/titles/${titleId}/simulate-payment`,
            z.object({ status: z.string(), settled: z.boolean() }),
            { method: 'POST', body: input },
        );
        revalidatePath(`/operacoes/titulos/${titleId}`);
        return { ok: true, data };
    } catch (error) {
        return failure(error, 'Não foi possível simular o pagamento.');
    }
}
