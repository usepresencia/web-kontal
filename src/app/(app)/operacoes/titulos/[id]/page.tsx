import {
    loadChargeAction,
    loadChargeOptionsAction,
    loadPendingSettlementsAction,
} from '@/actions/asaas';
import { EntryForm } from '@/lib/_components/transactions/entry-form';
import { formatAmount } from '@/lib/_utils/money';
import { TITLE_TYPE_LABELS, formatDate } from '@/lib/_utils/title-labels';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { NO_CHARGE_OPTIONS } from '@/lib/api/schemas/asaas';
import { accountPageSchema } from '@/lib/api/schemas/billing';
import { presetSchema } from '@/lib/api/schemas/preset';
import { entryPageSchema, titleSchema } from '@/lib/api/schemas/title';
import Link from 'next/link';
import { z } from 'zod';
import { StatusBadge } from '../../_components/status-badge';
import { ChargeCard } from './_components/charge-card';
import { PendingSettlementBanner } from './_components/pending-settlement-banner';
import { DeleteTitleButton, EntriesTable, WriteOffForm } from './_components/title-actions';
import { TitleEditForm } from './_components/title-edit-form';

/** Falha da API (sem permissão, por exemplo) não derruba a página; o redirecionamento de sessão segue valendo. */
function ignoreApiError<T>(fallback: T) {
    return (error: unknown): T => {
        if (error instanceof ApiError) return fallback;
        throw error;
    };
}

export default async function TitlePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    z.uuid().parse(id);

    const title = await apiFetch(`/titles/${id}`, titleSchema);
    const [entries, preset] = await Promise.all([
        apiFetch(`/titles/${id}/entries?page=1&pageSize=100`, entryPageSchema),
        apiFetch(`/presets/${title.presetId}`, presetSchema),
    ]);
    const accounts = await apiFetch(
        `/billing-accounts?planId=${preset.billingPlanId}&page=1&pageSize=100`,
        accountPageSchema,
    );
    const cashAccounts = accounts.items
        .filter(
            account =>
                account.accountType === 'ANALYTIC' &&
                account.isActive &&
                account.nature === 'ASSET',
        )
        .map(account => ({ value: account.id, label: `${account.code} ${account.name}` }));

    const [charge, chargeOptions, pending] = await Promise.all([
        title.type === 'INCOME' ? loadChargeAction(id).catch(ignoreApiError(null)) : null,
        title.type === 'INCOME' ? loadChargeOptionsAction() : NO_CHARGE_OPTIONS,
        loadPendingSettlementsAction()
            .then(items => items.filter(item => item.titleId === id))
            .catch(ignoreApiError([])),
    ]);

    const listPath = title.type === 'EXPENSE' ? '/operacoes/pagar' : '/operacoes/receber';
    const today = new Date().toISOString().slice(0, 10);

    return (
        <div className="max-w-4xl space-y-8">
            <header className="space-y-2">
                <Link href={listPath} className="text-muted-foreground text-sm underline">
                    ← {TITLE_TYPE_LABELS[title.type]}
                </Link>
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">{title.description}</h1>
                    <StatusBadge status={title.status} />
                </div>
                <p className="text-muted-foreground text-sm">
                    Valor {formatAmount(title.amount)} · Baixado {formatAmount(title.settledAmount)}{' '}
                    · Saldo {formatAmount(title.remainingAmount)} · Vence em{' '}
                    {formatDate(title.expirationDate)}
                    {title.seriesId && (
                        <>
                            {' '}
                            ·{' '}
                            <Link href="/operacoes/parcelamentos" className="underline">
                                ver parcelamentos
                            </Link>
                        </>
                    )}
                </p>
            </header>

            <PendingSettlementBanner pending={pending} />

            {title.type === 'INCOME' && (
                <ChargeCard
                    titleId={id}
                    titleStatus={title.status}
                    canCharge={chargeOptions.enabled}
                    charge={charge}
                    dev={process.env.NODE_ENV === 'development'}
                />
            )}

            <TitleEditForm title={title} />

            <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold">Transações</h2>
                <EntriesTable titleId={id} entries={entries.items} />
            </section>

            {title.status === 'OPEN' && (
                <>
                    <EntryForm
                        titleId={id}
                        accounts={cashAccounts}
                        today={today}
                        paying={title.type === 'EXPENSE'}
                    />
                    <WriteOffForm titleId={id} />
                </>
            )}

            <DeleteTitleButton title={title} />
        </div>
    );
}
