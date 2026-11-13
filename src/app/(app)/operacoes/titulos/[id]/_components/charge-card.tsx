'use client';

import {
    cancelChargeAction,
    createChargeAction,
    simulateAsaasPaymentAction,
} from '@/actions/asaas';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { ASAAS_METHOD_LABELS, CHARGE_STATUS_LABELS } from '@/lib/_utils/asaas-labels';
import { formatAmount } from '@/lib/_utils/money';
import { notify } from '@/lib/_utils/notify';
import type { Charge } from '@/lib/api/schemas/asaas';
import { Copy, FlaskConical, Link2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Cobrança do título no Asaas: estado, link para o cliente e ações (gerar, cancelar, simular em dev). */
export function ChargeCard({
    titleId,
    titleStatus,
    canCharge,
    charge,
    dev,
}: {
    titleId: string;
    titleStatus: 'OPEN' | 'SETTLED' | 'WRITTEN_OFF';
    /** A integração com o Asaas está ativa para esta empresa. */
    canCharge: boolean;
    charge: Charge | null;
    /** Mostra a simulação de pagamento (só em desenvolvimento). */
    dev: boolean;
}) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [interest, setInterest] = useState('');
    const open = charge?.status === 'PENDING' || charge?.status === 'OVERDUE';

    if (!charge && !(canCharge && titleStatus === 'OPEN')) return null;

    const run = async (work: () => Promise<{ ok: boolean; message?: string }>, done?: string) => {
        setBusy(true);
        let result: { ok: boolean; message?: string };
        try {
            result = await work();
        } catch {
            notify('error', 'Não foi possível concluir. Tente novamente.');
            return;
        } finally {
            setBusy(false);
        }
        if (result.ok) {
            if (done) notify('success', done);
            router.refresh();
        } else notify('error', result.message ?? 'Não foi possível concluir.');
    };

    return (
        <section aria-label="Cobrança" className="bg-card space-y-4 rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-3">
                <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                    <Link2 className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-semibold">Cobrança</h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {charge
                            ? `${CHARGE_STATUS_LABELS[charge.status]} · ${formatAmount(charge.amount)}`
                            : 'Gere um link de pagamento para o cliente (PIX, boleto ou cartão).'}
                    </p>
                </div>
            </div>
            {charge && (
                <div className="space-y-3 text-sm">
                    <p>
                        <span className="text-muted-foreground">Meio: </span>
                        {charge.billingType
                            ? ASAAS_METHOD_LABELS[charge.billingType]
                            : `o cliente escolhe (${charge.methods.map(method => ASAAS_METHOD_LABELS[method]).join(', ')})`}
                    </p>
                    {charge.status !== 'CANCELLED' && (
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                readOnly
                                aria-label="Link de pagamento"
                                value={charge.link}
                                className="bg-background h-10 min-w-0 flex-1 rounded-full px-4 text-sm outline-none"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                    void navigator.clipboard?.writeText(charge.link);
                                    notify('success', 'Link copiado.');
                                }}
                            >
                                <Copy className="size-4" aria-hidden="true" />
                                Copiar link
                            </Button>
                        </div>
                    )}
                    {charge.outdated && (
                        <p role="status" className="text-destructive">
                            A cobrança está desatualizada: o Asaas não aceitou a última alteração do
                            título.
                        </p>
                    )}
                    {charge.lastError && (
                        <p className="text-muted-foreground">Último erro: {charge.lastError}</p>
                    )}
                </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
                {(!charge || charge.status === 'CANCELLED') && titleStatus === 'OPEN' && (
                    <Button
                        type="button"
                        variant="save"
                        size="action"
                        disabled={busy}
                        onClick={() => run(() => createChargeAction(titleId), 'Cobrança gerada.')}
                    >
                        Gerar cobrança
                    </Button>
                )}
                {open && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={busy}
                        onClick={() => setConfirmCancel(true)}
                    >
                        Cancelar cobrança
                    </Button>
                )}
            </div>
            {dev && open && (
                <div className="bg-background/60 flex flex-wrap items-end gap-3 rounded-xl p-3">
                    <span className="text-muted-foreground flex items-center gap-2 text-xs">
                        <FlaskConical className="size-4" aria-hidden="true" />
                        Simulação de desenvolvimento
                    </span>
                    <input
                        aria-label="Juros simulados (R$)"
                        inputMode="decimal"
                        placeholder="Juros (R$)"
                        value={interest}
                        onChange={event => setInterest(event.target.value)}
                        className="bg-card h-10 w-32 rounded-full px-4 text-sm outline-none"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                            const value = Number(interest.replace(',', '.'));
                            void run(
                                () =>
                                    simulateAsaasPaymentAction(
                                        titleId,
                                        Number.isFinite(value) && interest.trim() !== ''
                                            ? { interestValue: value }
                                            : {},
                                    ),
                                'Pagamento simulado.',
                            );
                        }}
                    >
                        Simular pagamento
                    </Button>
                </div>
            )}
            <ConfirmationDialog
                open={confirmCancel}
                onOpenChange={setConfirmCancel}
                title="Cancelar a cobrança?"
                description="O link deixa de funcionar e o cliente não consegue mais pagar por ele."
                confirmLabel="Cancelar cobrança"
                variant="destructive"
                onConfirm={() => run(() => cancelChargeAction(titleId), 'Cobrança cancelada.')}
            />
        </section>
    );
}
