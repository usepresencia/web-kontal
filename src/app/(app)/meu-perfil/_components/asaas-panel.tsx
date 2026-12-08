'use client';

import {
    connectAsaasAction,
    disconnectAsaasAction,
    reconnectAsaasWebhookAction,
    testAsaasAction,
    updateAsaasAction,
    type AsaasActionResult,
} from '@/actions/asaas';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { PENDING_REASON_LABELS, ROLE_LABELS } from '@/lib/_utils/asaas-labels';
import { notify } from '@/lib/_utils/notify';
import type { AsaasIntegration, PendingSettlement, PresetReadiness } from '@/lib/api/schemas/asaas';
import { FlaskConical } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ConnectForm } from './asaas-connect-form';
import { ConnectedView } from './asaas-connected-view';

type Option = { value: string; label: string };

/** Integração com o Asaas: chave da própria empresa, meios aceitos, conta de destino e pendências. */
export function AsaasPanel({
    integration,
    accounts,
    feeAccounts,
    readiness,
    pending,
}: {
    integration: AsaasIntegration | null;
    accounts: Option[];
    feeAccounts: Option[];
    readiness: PresetReadiness[];
    pending: PendingSettlement[];
}) {
    const [current, setCurrent] = useState(integration);
    useEffect(() => setCurrent(integration), [integration]);
    /** URL e token do webhook manual: só vêm na resposta de conectar e não voltam do servidor. */
    const [webhook, setWebhook] = useState<AsaasIntegration['webhook']>(undefined);
    const received = (data: AsaasIntegration) => {
        setCurrent(data);
        setWebhook(data.webhook);
    };
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmRemove, setConfirmRemove] = useState(false);

    const run = async <T,>(
        work: () => Promise<AsaasActionResult<T>>,
        done: (data: T) => void,
    ): Promise<void> => {
        setBusy(true);
        setError(null);
        let result: AsaasActionResult<T>;
        try {
            result = await work();
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
            return;
        } finally {
            setBusy(false);
        }
        if (result.ok) done('data' in result ? (result.data as T) : (undefined as T));
        else setError(result.message);
    };

    return (
        <div className="space-y-5">
            {(current?.simulated ?? false) && (
                <p className="bg-background/60 text-muted-foreground flex items-center gap-2 rounded-xl p-3 text-xs">
                    <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
                    Simulação ativa: o Asaas é simulado e nenhuma cobrança real é criada.
                </p>
            )}
            {error && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            {current ? (
                <ConnectedView
                    key={current.id + current.apiKeyLast4}
                    integration={current}
                    accounts={accounts}
                    feeAccounts={feeAccounts}
                    busy={busy}
                    webhook={webhook}
                    onTest={() => run(testAsaasAction, data => setCurrent(data))}
                    onReconnect={() => run(reconnectAsaasWebhookAction, received)}
                    onSave={patch =>
                        run(
                            () => updateAsaasAction(patch),
                            data => {
                                setCurrent(data);
                                notify('success', 'Integração atualizada.');
                            },
                        )
                    }
                    onRemove={() => setConfirmRemove(true)}
                />
            ) : (
                <ConnectForm
                    accounts={accounts}
                    busy={busy}
                    onConnect={input =>
                        run(
                            () => connectAsaasAction(input),
                            data => {
                                received(data);
                                notify('success', 'Asaas conectado.');
                            },
                        )
                    }
                />
            )}
            {current && readiness.length > 0 && (
                <div role="status" className="bg-background space-y-2 rounded-2xl p-4 text-sm">
                    <p className="font-semibold">Falta uma conta para lançar encargos</p>
                    {readiness.map(item => (
                        <p key={item.presetId} className="text-muted-foreground">
                            O histórico padrão <strong>{item.name}</strong> não tem a conta de{' '}
                            {item.missingRoles.map(role => ROLE_LABELS[role] ?? role).join(', ')}.
                            Pagamentos com juros ou multa ficam pendentes até você ligar uma conta.
                        </p>
                    ))}
                    <Link
                        href="/cadastros/plano-de-contas?aba=presets"
                        className="text-foreground underline underline-offset-4"
                    >
                        Históricos padrão
                    </Link>
                </div>
            )}
            {current && pending.length > 0 && (
                <section aria-label="Recebimentos aguardando correção" className="space-y-2">
                    <h3 className="font-display text-base font-semibold">
                        Recebimentos aguardando correção
                    </h3>
                    <ul className="space-y-2">
                        {pending.map(item => (
                            <li key={item.id} className="bg-background rounded-2xl p-4 text-sm">
                                <Link
                                    href={`/operacoes/titulos/${item.titleId}`}
                                    className="font-semibold underline-offset-4 hover:underline"
                                >
                                    {item.titleDescription} · R$ {item.amount}
                                </Link>
                                <p className="text-muted-foreground mt-1">
                                    {PENDING_REASON_LABELS[item.reason]}. {item.message}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <ConfirmationDialog
                open={confirmRemove}
                onOpenChange={setConfirmRemove}
                title="Remover a integração com o Asaas?"
                description="As cobranças deixam de ser geradas e os pagamentos novos não darão baixa automática. Cobranças já criadas continuam no Asaas."
                confirmLabel="Remover"
                variant="destructive"
                onConfirm={async () => {
                    const result = await disconnectAsaasAction();
                    if (result.ok) {
                        setCurrent(null);
                        setWebhook(undefined);
                    } else setError(result.message);
                }}
            />
        </div>
    );
}
