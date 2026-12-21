'use server';

import { getTitlePartiesAction, type PartyOption } from '@/actions/parties';
import { flash } from '@/lib/_utils/flash-server';
import { formDataToObject, stateFromZodError, type FormState } from '@/lib/_utils/form';
import { SUCCESS } from '@/lib/_utils/toast-messages';
import { apiFetch, apiFetchAllPages } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    NO_CHARGE_OPTIONS,
    chargeOptionsSchema,
    type ChargeOptions,
} from '@/lib/api/schemas/asaas';
import { accountPageSchema } from '@/lib/api/schemas/billing';
import { presetPageSchema, presetSchema } from '@/lib/api/schemas/preset';
import {
    entryCreateSchema,
    entryPageSchema,
    entrySchema,
    seriesDetailSchema,
    seriesExtendSchema,
    titleCreateSchema,
    titlePageSchema,
    titleSchema,
    titleUpdateSchema,
    writeOffSchema,
    type SeriesDetail,
    type Title,
    type TitleEntry,
} from '@/lib/api/schemas/title';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const INVALID_ID: FormState = { ok: false, message: 'Identificador inválido.' };
const isUuid = (value: string) => z.uuid().safeParse(value).success;

const HOME_PATH = '/home';
const ENTRIES_PATH = '/operacoes/transacoes';

const LIST_PATHS = { EXPENSE: '/operacoes/pagar', INCOME: '/operacoes/receber' } as const;

/** Atualiza as telas que mostram o título e suas transações: detalhes, listas, transações e home. */
function revalidateTitleViews(titleId: string): void {
    revalidatePath(`/operacoes/titulos/${titleId}`);
    revalidatePath(HOME_PATH);
    revalidatePath(ENTRIES_PATH);
    Object.values(LIST_PATHS).forEach(path => revalidatePath(path));
}

/** Cria um título; com repetição, cria a série. Com "pagar/receber agora", registra a transação do valor total em seguida. */
export async function createTitleAction(_prev: FormState, formData: FormData): Promise<FormState> {
    const parsed = titleCreateSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    const {
        repeat,
        frequency,
        count,
        until,
        isOpening,
        openingDate,
        settledAmount,
        payNow,
        paymentAccountId,
        paymentMethod,
        paidAt,
        chargeEnabled,
        chargeMethods,
        ...title
    } = parsed.data;
    const charge =
        repeat !== 'NONE' || isOpening || chargeEnabled === undefined
            ? undefined
            : chargeEnabled === 'true' && !payNow
              ? { enabled: true, ...(chargeMethods ? { methods: chargeMethods } : {}) }
              : { enabled: false };
    let created: Title | null = null;
    try {
        if (repeat === 'NONE') {
            created = await apiFetch('/titles', titleSchema, {
                method: 'POST',
                body: isOpening
                    ? { ...title, isOpening, openingDate, settledAmount }
                    : charge
                      ? { ...title, charge }
                      : title,
            });
        } else {
            await apiFetch('/title-series', seriesDetailSchema, {
                method: 'POST',
                body: { ...title, kind: repeat, frequency, count, until },
            });
        }
    } catch (error) {
        return stateFromApiError(error);
    }

    let result: FormState = {
        ok: true,
        ...(repeat === 'NONE' ? SUCCESS.titleCreated : SUCCESS.seriesCreated),
    };
    if (created?.chargeWarning)
        result = {
            ok: true,
            title: 'Título criado, sem cobrança',
            message: created.chargeWarning,
        };
    if (payNow && created) {
        try {
            await apiFetch(`/titles/${created.id}/entries`, entrySchema, {
                method: 'POST',
                body: {
                    billingAccountId: paymentAccountId,
                    principalAmount: created.amount,
                    paidAt,
                    paymentMethod,
                },
            });
        } catch (error) {
            const failure = stateFromApiError(error);
            result = {
                ok: true,
                title: 'Título criado, sem transação',
                message: `O título foi criado, mas a transação não foi registrada: ${failure.message ?? 'erro desconhecido'}`,
            };
        }
    }
    revalidatePath(LIST_PATHS[title.type]);
    revalidatePath(HOME_PATH);
    if (payNow) revalidatePath(ENTRIES_PATH);
    return result;
}

/** Atualiza descrição, vencimento e juros de um título. */
export async function updateTitleAction(
    titleId: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    if (!isUuid(titleId)) return INVALID_ID;
    const parsed = titleUpdateSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch(`/titles/${titleId}`, titleSchema, { method: 'PUT', body: parsed.data });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath(`/operacoes/titulos/${titleId}`);
    return { ok: true, ...SUCCESS.titleUpdated };
}

/** Exclui um título e volta à lista do tipo dele. */
export async function deleteTitleAction(
    titleId: string,
    type: keyof typeof LIST_PATHS,
): Promise<FormState> {
    if (!isUuid(titleId) || !Object.hasOwn(LIST_PATHS, type)) return INVALID_ID;
    try {
        await apiFetch(`/titles/${titleId}`, z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath(LIST_PATHS[type]);
    await flash(SUCCESS.titleDeleted);
    redirect(LIST_PATHS[type]);
}

/** Exclui um título pela lista, que continua aberta com os mesmos filtros. */
export async function removeTitleAction(titleId: string): Promise<FormState> {
    if (!isUuid(titleId)) return INVALID_ID;
    try {
        await apiFetch(`/titles/${titleId}`, z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateTitleViews(titleId);
    return { ok: true };
}

/** Registra uma baixa (pagamento ou recebimento) no título. */
export async function createEntryAction(
    titleId: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    if (!isUuid(titleId)) return INVALID_ID;
    const parsed = entryCreateSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch(`/titles/${titleId}/entries`, entrySchema, {
            method: 'POST',
            body: parsed.data,
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateTitleViews(titleId);
    return { ok: true, ...SUCCESS.transactionCreated };
}

/** Dá baixa no saldo em aberto sem pagamento (perda). */
export async function writeOffTitleAction(
    titleId: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    if (!isUuid(titleId)) return INVALID_ID;
    const parsed = writeOffSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch(`/titles/${titleId}/write-off`, entrySchema, {
            method: 'POST',
            body: parsed.data,
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateTitleViews(titleId);
    return { ok: true, ...SUCCESS.writeOff };
}

/** Exclui uma baixa do título. */
export async function deleteEntryAction(titleId: string, entryId: string): Promise<FormState> {
    if (!isUuid(titleId) || !isUuid(entryId)) return INVALID_ID;
    try {
        await apiFetch(`/entries/${entryId}`, z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateTitleViews(titleId);
    return { ok: true };
}

/** Busca um parcelamento (série) com as ocorrências, para os detalhes; `null` se não existir. */
export async function getSeriesAction(seriesId: string): Promise<SeriesDetail | null> {
    if (!isUuid(seriesId)) return null;
    try {
        return await apiFetch(`/title-series/${seriesId}`, seriesDetailSchema);
    } catch (error) {
        if (error instanceof ApiError && error.status < 500) return null;
        throw error;
    }
}

/** Estende um parcelamento com mais ocorrências (quantidade ou data final). */
export async function extendSeriesAction(
    seriesId: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    if (!isUuid(seriesId)) return INVALID_ID;
    const parsed = seriesExtendSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch(`/title-series/${seriesId}/extend`, seriesDetailSchema, {
            method: 'POST',
            body: parsed.data,
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/operacoes/parcelamentos');
    Object.values(LIST_PATHS).forEach(path => revalidatePath(path));
    return { ok: true, ...SUCCESS.seriesExtended };
}

/** Cancela um parcelamento, removendo as ocorrências ainda sem baixa. */
export async function cancelSeriesAction(seriesId: string): Promise<FormState> {
    if (!isUuid(seriesId)) return INVALID_ID;
    try {
        await apiFetch(`/title-series/${seriesId}`, z.unknown(), { method: 'DELETE' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/operacoes/parcelamentos');
    await flash(SUCCESS.seriesCancelled);
    redirect('/operacoes/parcelamentos');
}

/** Baixas de um título (até 100), para o modal de detalhes; vazio se o título não existe. */
export async function getTitleEntriesAction(titleId: string): Promise<TitleEntry[]> {
    if (!isUuid(titleId)) return [];
    try {
        const page = await apiFetch(
            `/titles/${titleId}/entries?page=1&pageSize=100`,
            entryPageSchema,
        );
        return page.items;
    } catch (error) {
        if (error instanceof ApiError && error.status < 500) return [];
        throw error;
    }
}

export type TitleFormOptions = {
    /** Clientes ou fornecedores ativos do tipo do título, com o preset padrão de cada um. */
    parties: PartyOption[];
    /** `defaultAccountId` é a despesa do histórico padrão, para pré-preencher a conta de destino. */
    presets: { value: string; label: string; defaultAccountId: string | null }[];
    destinationAccounts: { value: string; label: string }[];
    /** Contas financeiras (ativo analítico ativo) para a baixa na hora. */
    financialAccounts: { value: string; label: string }[];
    /** Opções de cobrança no Asaas (só conta a receber). */
    charge?: ChargeOptions;
};

const EMPTY_OPTIONS: TitleFormOptions = {
    parties: [],
    presets: [],
    destinationAccounts: [],
    financialAccounts: [],
};

/** Clientes ou fornecedores, presets ativos, as contas financeiras da baixa na hora e, no título a pagar, as contas de destino (ativo ou despesa). */
export async function getTitleFormOptionsAction(
    type: 'INCOME' | 'EXPENSE',
): Promise<TitleFormOptions> {
    if (type !== 'INCOME' && type !== 'EXPENSE') return EMPTY_OPTIONS;

    const [presets, accountItems, parties] = await Promise.all([
        apiFetch('/presets?page=1&pageSize=100&isActive=true', presetPageSchema),
        apiFetchAllPages('/billing-accounts', accountPageSchema),
        getTitlePartiesAction(type),
    ]);
    const analytic = accountItems.filter(
        account => account.accountType === 'ANALYTIC' && account.isActive,
    );
    const toOption = (account: (typeof analytic)[number]) => ({
        value: account.id,
        label: `${account.code} ${account.name}`,
    });

    const charge = type === 'INCOME' ? await loadChargeOptions() : undefined;

    return {
        parties,
        ...(charge ? { charge } : {}),
        presets: presets.items.map(preset => ({
            value: preset.id,
            label: preset.name,
            defaultAccountId: preset.accounts?.expense?.id ?? null,
        })),
        destinationAccounts:
            type === 'EXPENSE'
                ? analytic
                      .filter(account => account.nature === 'ASSET' || account.nature === 'EXPENSE')
                      .map(toOption)
                : [],
        financialAccounts: analytic.filter(account => account.nature === 'ASSET').map(toOption),
    };
}

/** Meios e padrão da cobrança no Asaas; sem integração ou sem permissão, o bloco some. */
async function loadChargeOptions(): Promise<ChargeOptions> {
    try {
        return await apiFetch('/company/charge-options', chargeOptionsSchema);
    } catch (error) {
        if (error instanceof ApiError) return NO_CHARGE_OPTIONS;
        throw error;
    }
}

/** Contas financeiras (ativo analítico ativo) do plano do título, para escolher onde registrar a baixa. */
export async function getTitlePaymentAccountsAction(
    titleId: string,
): Promise<{ value: string; label: string }[]> {
    if (!isUuid(titleId)) return [];
    try {
        const title = await apiFetch(`/titles/${titleId}`, titleSchema);
        const preset = await apiFetch(`/presets/${title.presetId}`, presetSchema);
        const accounts = await apiFetch(
            `/billing-accounts?planId=${preset.billingPlanId}&page=1&pageSize=100`,
            accountPageSchema,
        );
        return accounts.items
            .filter(
                account =>
                    account.accountType === 'ANALYTIC' &&
                    account.isActive &&
                    account.nature === 'ASSET',
            )
            .map(account => ({ value: account.id, label: `${account.code} ${account.name}` }));
    } catch (error) {
        if (error instanceof ApiError && error.status < 500) return [];
        throw error;
    }
}

/** Busca um título pelo identificador, para abrir seus detalhes; `null` se não existir. */
export async function getTitleAction(titleId: string): Promise<Title | null> {
    if (!isUuid(titleId)) return null;
    try {
        return await apiFetch(`/titles/${titleId}`, titleSchema);
    } catch (error) {
        if (error instanceof ApiError && error.status < 500) return null;
        throw error;
    }
}

/** Títulos em aberto de um tipo (até 100), para escolher qual pagar ou receber. */
export async function getOpenTitlesAction(type: 'INCOME' | 'EXPENSE'): Promise<Title[]> {
    if (type !== 'INCOME' && type !== 'EXPENSE') return [];
    try {
        const page = await apiFetch(
            `/titles?type=${type}&status=OPEN&page=1&pageSize=100`,
            titlePageSchema,
        );
        return page.items;
    } catch (error) {
        if (error instanceof ApiError && error.status < 500) return [];
        throw error;
    }
}
