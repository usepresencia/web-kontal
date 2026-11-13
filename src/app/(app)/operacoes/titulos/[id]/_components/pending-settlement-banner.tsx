'use client';

import {
    dismissPendingAction,
    loadPendingOptionsAction,
    resolvePendingAction,
    retryPendingAction,
} from '@/actions/asaas';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { PENDING_REASON_LABELS, ROLE_LABELS } from '@/lib/_utils/asaas-labels';
import { cn } from '@/lib/_utils/cn';
import { notify } from '@/lib/_utils/notify';
import type { PendingOptions, PendingSettlement } from '@/lib/api/schemas/asaas';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Recebimentos do Asaas que ainda não viraram baixa, com a correção do histórico padrão em um clique. */
export function PendingSettlementBanner({ pending }: { pending: PendingSettlement[] }) {
    if (pending.length === 0) return null;
    return (
        <section aria-label="Recebimento aguardando correção" className="space-y-3">
            {pending.map(item => (
                <PendingItem key={item.id} item={item} />
            ))}
        </section>
    );
}

function PendingItem({ item }: { item: PendingSettlement }) {
    const router = useRouter();
    const fixable = item.reason === 'MISSING_ROLE' && item.missingRole !== null;
    const [options, setOptions] = useState<PendingOptions | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [wholePlan, setWholePlan] = useState(false);
    const [picking, setPicking] = useState(false);
    const [chosen, setChosen] = useState('');
    const [stillPending, setStillPending] = useState(false);
    const [confirmDismiss, setConfirmDismiss] = useState(false);

    useEffect(() => {
        if (!fixable) return;
        let active = true;
        void loadPendingOptionsAction(item.id).then(result => active && setOptions(result));
        return () => {
            active = false;
        };
    }, [fixable, item.id]);

    const suggestion = options
        ? ((options.copiedFrom
              ? options.candidates.find(c => c.accountId === options.copiedFrom!.accountId)
              : options.candidates.find(c => c.score > 0)) ?? null)
        : null;

    const resolve = async (
        action: { type: 'LINK'; accountId: string } | { type: 'CREATE_DEFAULT' },
    ) => {
        setBusy(true);
        setError(null);
        let result: Awaited<ReturnType<typeof resolvePendingAction>>;
        try {
            result = await resolvePendingAction({
                id: item.id,
                action,
                scope: wholePlan ? 'PLAN' : 'PRESET',
            });
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
            return;
        } finally {
            setBusy(false);
        }
        if (!result.ok) {
            setError(result.message);
            return;
        }
        notify(
            'success',
            result.data.settled > 0
                ? `Pronto: ${result.data.settled} recebimento(s) com baixa.`
                : 'Conta vinculada.',
        );
        router.refresh();
    };

    const retry = async () => {
        setBusy(true);
        setError(null);
        setStillPending(false);
        try {
            const result = await retryPendingAction(item.id);
            if (!result.ok) setError(result.message);
            else if (result.data.settled > 0) {
                notify('success', 'Pronto: o recebimento recebeu baixa.');
                router.refresh();
            } else setStillPending(true);
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
        } finally {
            setBusy(false);
        }
    };

    const dismiss = async () => {
        const result = await dismissPendingAction(item.id);
        if (!result.ok) {
            setError(result.message);
            return;
        }
        notify('success', 'Aviso dispensado.');
        router.refresh();
    };

    return (
        <div className="bg-card space-y-3 rounded-2xl p-5 shadow-sm">
            <div>
                <h2 className="font-display text-lg font-semibold">
                    Recebimento do Asaas aguardando correção
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                    {PENDING_REASON_LABELS[item.reason]} · R$ {item.amount}. {item.message}
                </p>
            </div>
            {fixable && options && (
                <div className="space-y-3 text-sm">
                    <p>
                        {options.copiedFrom && suggestion
                            ? `O histórico padrão «${options.copiedFrom.presetName}» já usa «${suggestion.name}» para ${ROLE_LABELS[options.role] ?? options.role}. Usar «${suggestion.name}» em «${options.presetName}»?`
                            : suggestion
                              ? `Encontramos «${suggestion.name}» no plano. Usar «${suggestion.name}» para ${ROLE_LABELS[options.role] ?? options.role} em «${options.presetName}»?`
                              : `O histórico padrão «${options.presetName}» precisa de uma conta de ${ROLE_LABELS[options.role] ?? options.role}.`}
                    </p>
                    <button
                        type="button"
                        role="checkbox"
                        aria-checked={wholePlan}
                        aria-label="Aplicar a todos os históricos padrão do plano que ainda não têm esta conta"
                        disabled={busy}
                        onClick={() => setWholePlan(value => !value)}
                        className="focus-visible:ring-ring flex items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-2"
                    >
                        <span
                            className={cn(
                                'flex size-4 shrink-0 items-center justify-center rounded border',
                                wholePlan
                                    ? 'bg-primary border-primary text-primary-foreground'
                                    : 'border-input bg-card',
                            )}
                            aria-hidden="true"
                        >
                            {wholePlan && <Check className="size-3" />}
                        </span>
                        Aplicar a todos os históricos padrão do plano que ainda não têm esta conta
                    </button>
                    {picking && (
                        <div className="flex flex-wrap items-end gap-2">
                            <div className="min-w-0 flex-1">
                                <PillCombobox
                                    label="Conta"
                                    name="accountId"
                                    value={chosen}
                                    onChange={setChosen}
                                    options={options.candidates.map(candidate => ({
                                        value: candidate.accountId,
                                        label: `${candidate.code} ${candidate.name}`,
                                    }))}
                                    className={FILTER_PILL_CLASS}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="save"
                                disabled={busy || chosen === ''}
                                onClick={() => resolve({ type: 'LINK', accountId: chosen })}
                            >
                                Usar conta escolhida
                            </Button>
                        </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                        {suggestion && (
                            <Button
                                type="button"
                                variant="save"
                                size="action"
                                disabled={busy}
                                onClick={() =>
                                    resolve({ type: 'LINK', accountId: suggestion.accountId })
                                }
                            >
                                Usar essa conta
                            </Button>
                        )}
                        {options.candidates.length > 0 && (
                            <Button
                                type="button"
                                variant="cancel"
                                size="action"
                                disabled={busy}
                                onClick={() => setPicking(value => !value)}
                            >
                                Escolher outra
                            </Button>
                        )}
                        {options.canCreateDefault && (
                            <Button
                                type="button"
                                variant="cancel"
                                size="action"
                                disabled={busy}
                                onClick={() => resolve({ type: 'CREATE_DEFAULT' })}
                            >
                                Criar conta padrão
                            </Button>
                        )}
                    </div>
                </div>
            )}
            {!fixable && (
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="save"
                        size="action"
                        disabled={busy}
                        onClick={() => void retry()}
                    >
                        Tentar de novo
                    </Button>
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={busy}
                        onClick={() => setConfirmDismiss(true)}
                    >
                        Dispensar aviso
                    </Button>
                </div>
            )}
            {stillPending && (
                <p role="status" className="text-muted-foreground text-sm">
                    Ainda não foi possível lançar a baixa. Confira o motivo acima e tente de novo.
                </p>
            )}
            {error && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            <ConfirmationDialog
                open={confirmDismiss}
                onOpenChange={setConfirmDismiss}
                title="Dispensar este aviso?"
                description="O recebimento continua no Asaas, mas o Kontal deixa de avisar e de tentar a baixa. Faça isso só se já resolveu por outro caminho."
                confirmLabel="Dispensar"
                variant="destructive"
                onConfirm={dismiss}
            />
        </div>
    );
}
