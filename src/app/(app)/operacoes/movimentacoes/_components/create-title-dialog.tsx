'use client';

import { createMovementTitleAction } from '@/actions/bank-movements';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    MODAL_CLASS,
} from '@/lib/_components/ui/dialog';
import { notify } from '@/lib/_utils/notify';
import { PAYMENT_METHOD_LABELS } from '@/lib/_utils/title-labels';
import type { BankMovement, MovementPaymentMethod } from '@/lib/api/schemas/bank-movement';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTitleFormOptions } from '../../_hooks/use-title-form-options';

const METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
    value,
    label,
}));

/** Cria o título da movimentação (a receber na entrada, a pagar na saída) e o baixa, com a parte e o histórico escolhidos. */
export function CreateTitleDialog({
    movement,
    open,
    onClose,
}: {
    movement: BankMovement;
    open: boolean;
    onClose: () => void;
}) {
    const router = useRouter();
    const incoming = movement.direction === 'IN';
    const options = useTitleFormOptions(open, incoming ? 'INCOME' : 'EXPENSE');
    const [partyId, setPartyId] = useState('');
    const [presetId, setPresetId] = useState('');
    const [method, setMethod] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!options) return;
        const document = movement.counterparty.document;
        const party = document ? options.parties.find(item => item.document === document) : null;
        const used = movement.suggestions?.presets.find(preset => preset.usedByPayer)?.id;
        setPartyId(party?.value ?? '');
        setPresetId(party?.defaultPresetId ?? used ?? '');
        setMethod('');
    }, [options, movement]);

    const needsMethod = movement.method === null;
    const ready = partyId !== '' && presetId !== '' && (!needsMethod || method !== '');

    const submit = async () => {
        setBusy(true);
        try {
            const result = await createMovementTitleAction(movement.id, {
                partyId,
                presetId,
                ...(needsMethod ? { paymentMethod: method as MovementPaymentMethod } : {}),
            });
            if (result.ok) notify('success', 'Título criado e baixado.');
            else notify('error', result.message);
            if (result.ok || result.reload) router.refresh();
            if (result.ok || result.reload) onClose();
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={next => !next && onClose()}>
            <DialogContent className={MODAL_CLASS}>
                <DialogHeader className="space-y-0.5">
                    <DialogTitle className="font-display text-xl font-bold tracking-tight">
                        Criar título
                    </DialogTitle>
                    <DialogDescription className="text-sm">
                        O Kontal cria o título {incoming ? 'a receber' : 'a pagar'} com o valor da
                        movimentação e já o baixa.
                    </DialogDescription>
                </DialogHeader>
                {options === null ? (
                    <p className="text-muted-foreground text-sm">Carregando…</p>
                ) : (
                    <div className="space-y-4">
                        <PillCombobox
                            label={incoming ? 'Cliente' : 'Fornecedor'}
                            name="partyId"
                            value={partyId}
                            onChange={setPartyId}
                            options={options.parties}
                            className={FILTER_PILL_CLASS}
                            disabled={busy}
                        />
                        <PillCombobox
                            label="Histórico padrão"
                            name="presetId"
                            value={presetId}
                            onChange={setPresetId}
                            options={options.presets}
                            className={FILTER_PILL_CLASS}
                            disabled={busy}
                        />
                        {needsMethod && (
                            <PillCombobox
                                label="Meio de pagamento"
                                name="paymentMethod"
                                value={method}
                                onChange={setMethod}
                                options={METHOD_OPTIONS}
                                className={FILTER_PILL_CLASS}
                                searchable={false}
                                disabled={busy}
                            />
                        )}
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="cancel"
                                size="action"
                                disabled={busy}
                                onClick={onClose}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                variant="save"
                                size="action"
                                disabled={busy || !ready}
                                onClick={() => void submit()}
                            >
                                Criar título
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
