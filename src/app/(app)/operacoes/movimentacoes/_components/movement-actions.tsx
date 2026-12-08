'use client';

import {
    ignoreMovementAction,
    linkMovementTitleAction,
    registerMovementFeeAction,
    type MovementActionResult,
} from '@/actions/bank-movements';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { formatAmount } from '@/lib/_utils/money';
import { notify } from '@/lib/_utils/notify';
import { PAYMENT_METHOD_LABELS, formatDate } from '@/lib/_utils/title-labels';
import type { BankMovement, MovementPaymentMethod } from '@/lib/api/schemas/bank-movement';
import { Link2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CreateTitleDialog } from './create-title-dialog';
import { RegisterTransferDialog } from './register-transfer-dialog';

const METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
    value,
    label,
}));

/** Ações que o dono pode tomar sobre uma movimentação pendente. */
export function MovementActions({ movement }: { movement: BankMovement }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState<'ignore' | 'fee' | 'create' | 'transfer' | null>(null);
    const [linking, setLinking] = useState<string | null>(null);
    const [method, setMethod] = useState('');
    const refund = movement.kind === 'REFUND' || movement.pendingReason === 'REFUND';
    const titles = refund ? [] : (movement.suggestions?.titles ?? []);

    const run = async (task: () => Promise<MovementActionResult>, success: string) => {
        setBusy(true);
        try {
            const result = await task();
            if (result.ok) notify('success', success);
            else notify('error', result.message);
            if (result.ok || result.reload) router.refresh();
        } finally {
            setBusy(false);
        }
    };

    const link = (titleId: string) =>
        run(
            () =>
                linkMovementTitleAction(movement.id, {
                    titleId,
                    ...(movement.method ? {} : { paymentMethod: method as MovementPaymentMethod }),
                }),
            'Movimentação vinculada ao título.',
        );

    return (
        <div className="space-y-3">
            {titles.length > 0 && (
                <ul className="space-y-2" aria-label="Títulos sugeridos">
                    {titles.map(title => (
                        <li key={title.id} className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="save"
                                size="action"
                                disabled={busy}
                                onClick={() => {
                                    if (movement.method) void link(title.id);
                                    else {
                                        setLinking(title.id);
                                        setMethod('');
                                    }
                                }}
                            >
                                <Link2 className="size-4" aria-hidden />
                                Vincular
                            </Button>
                            <span className="text-sm">
                                {title.description} · {formatAmount(title.remaining)} · vence{' '}
                                {formatDate(title.expirationDate)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {linking && (
                <div className="flex flex-wrap items-end gap-2">
                    <PillCombobox
                        label="Meio de pagamento"
                        ariaLabel="Meio de pagamento"
                        name="paymentMethod"
                        value={method}
                        onChange={setMethod}
                        options={METHOD_OPTIONS}
                        searchable={false}
                        className={FILTER_PILL_CLASS}
                        disabled={busy}
                    />
                    <Button
                        type="button"
                        variant="save"
                        size="action"
                        disabled={busy || method === ''}
                        onClick={() => void link(linking).then(() => setLinking(null))}
                    >
                        Confirmar vínculo
                    </Button>
                </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
                {!refund && movement.pendingReason !== 'TRANSFER_ACCOUNT_NEEDED' && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={busy}
                        onClick={() => setConfirm('create')}
                    >
                        Criar título
                    </Button>
                )}
                {!refund && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={busy}
                        onClick={() => setConfirm('transfer')}
                    >
                        Registrar como transferência
                    </Button>
                )}
                {!refund && movement.direction === 'OUT' && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={busy}
                        onClick={() => setConfirm('fee')}
                    >
                        Registrar como tarifa
                    </Button>
                )}
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={busy}
                    onClick={() => setConfirm('ignore')}
                >
                    Ignorar
                </Button>
            </div>
            <CreateTitleDialog
                movement={movement}
                open={confirm === 'create'}
                onClose={() => setConfirm(null)}
            />
            <RegisterTransferDialog
                movement={movement}
                open={confirm === 'transfer'}
                onClose={() => setConfirm(null)}
            />
            <ConfirmationDialog
                open={confirm === 'fee'}
                onOpenChange={open => !open && setConfirm(null)}
                title="Registrar como tarifa?"
                description="O Kontal lança a saída como despesa na conta de tarifas configurada na integração e debita o caixa do banco."
                confirmLabel="Registrar"
                onConfirm={() =>
                    run(() => registerMovementFeeAction(movement.id), 'Tarifa registrada.')
                }
            />
            <ConfirmationDialog
                open={confirm === 'ignore'}
                onOpenChange={open => !open && setConfirm(null)}
                title="Ignorar esta movimentação?"
                description="Ela sai da lista e nada é lançado. Faça isso só se já tratou por outro caminho."
                confirmLabel="Ignorar"
                variant="destructive"
                onConfirm={() =>
                    run(() => ignoreMovementAction(movement.id), 'Movimentação ignorada.')
                }
            />
        </div>
    );
}
