'use server';
import { loadAsaasAccountOptionsAction } from '@/actions/asaas';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import {
    bankMovementsSchema,
    movementPaymentMethodSchema,
    type BankMovement,
} from '@/lib/api/schemas/bank-movement';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

/** Resultado de uma decisão sobre a movimentação; `reload` pede para recarregar a lista. */
export type MovementActionResult = { ok: true } | { ok: false; message: string; reload: boolean };

const INVALID = { ok: false, message: 'Confira os dados informados.', reload: false } as const;
const OURS = ['BANK_MOVEMENT_', 'ASAAS_ACCOUNT_', 'PERIOD_CLOSED', 'VALIDATION_ERROR', 'TITLE_'];

/**
 * Erro da API vira mensagem para a tela: os códigos da conciliação mostram o texto da API; os
 * demais, só abaixo de 500. Qualquer erro que não é da API sobe, para o redirecionamento de
 * sessão do Next não ser engolido.
 */
const failure = (error: unknown, fallback: string): MovementActionResult => {
    if (!(error instanceof ApiError)) throw error;
    const ours = OURS.some(prefix => error.code.startsWith(prefix));
    return {
        ok: false,
        message: error.status < 500 || ours ? error.message : fallback,
        reload: error.code === 'BANK_MOVEMENT_NOT_PENDING',
    };
};

const paymentMethod = movementPaymentMethodSchema.optional();
const linkSchema = z.strictObject({ titleId: z.uuid(), paymentMethod });
const createSchema = z.strictObject({ partyId: z.uuid(), presetId: z.uuid(), paymentMethod });

async function decide(
    id: string,
    action: string,
    body: unknown,
    fallback: string,
): Promise<MovementActionResult> {
    if (!z.uuid().safeParse(id).success) return INVALID;
    try {
        await apiFetch(`/company/bank-movements/${id}/${action}`, z.undefined(), {
            method: 'POST',
            ...(body === undefined ? {} : { body }),
        });
    } catch (error) {
        return failure(error, fallback);
    }
    revalidatePath('/operacoes/movimentacoes');
    revalidatePath('/operacoes');
    return { ok: true };
}

/** Movimentações do banco pendentes de decisão, as mais recentes primeiro. */
export async function loadBankMovementsAction(): Promise<BankMovement[]> {
    return apiFetch('/company/bank-movements', bankMovementsSchema);
}

export async function ignoreMovementAction(id: string): Promise<MovementActionResult> {
    return decide(id, 'ignore', undefined, 'Não foi possível ignorar a movimentação.');
}

export async function registerMovementFeeAction(id: string): Promise<MovementActionResult> {
    return decide(id, 'register-fee', undefined, 'Não foi possível registrar a tarifa.');
}

export async function registerMovementTransferAction(
    id: string,
    accountId: string,
): Promise<MovementActionResult> {
    const parsed = z.uuid().safeParse(accountId);
    if (!parsed.success) return INVALID;
    return decide(
        id,
        'register-transfer',
        { accountId: parsed.data },
        'Não foi possível registrar a transferência.',
    );
}

export async function linkMovementTitleAction(
    id: string,
    input: z.input<typeof linkSchema>,
): Promise<MovementActionResult> {
    const parsed = linkSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    return decide(id, 'link-title', parsed.data, 'Não foi possível vincular o título.');
}

export async function createMovementTitleAction(
    id: string,
    input: z.input<typeof createSchema>,
): Promise<MovementActionResult> {
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    return decide(id, 'create-title', parsed.data, 'Não foi possível criar o título.');
}

/** Contas analíticas, ativas e de ativo, para escolher o outro lado de uma transferência. */
export async function loadTransferAccountsAction(): Promise<{ value: string; label: string }[]> {
    return loadAsaasAccountOptionsAction();
}
