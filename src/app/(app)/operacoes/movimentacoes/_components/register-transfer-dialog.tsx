'use client';

import {
    loadTransferAccountsAction,
    registerMovementTransferAction,
} from '@/actions/bank-movements';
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
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { useEffect, useMemo, useState } from 'react';
import { useMovementDecision } from '../_hooks/use-movement-decision';

type Option = { value: string; label: string };

/** Contas sugeridas pelo Kontal primeiro, depois as demais de ativo, sem repetir. */
function orderedOptions(movement: BankMovement, all: Option[]): Option[] {
    const suggested = (movement.suggestions?.accounts ?? []).map(account => ({
        value: account.id,
        label: `${account.code} ${account.name}`,
    }));
    const ids = new Set(suggested.map(option => option.value));
    return [...suggested, ...all.filter(option => !ids.has(option.value))];
}

/** Registra a movimentação como transferência entre o caixa do banco e a conta de ativo escolhida. */
export function RegisterTransferDialog({
    movement,
    open,
    onClose,
}: {
    movement: BankMovement;
    open: boolean;
    onClose: () => void;
}) {
    const [accounts, setAccounts] = useState<Option[] | null>(null);
    const [accountId, setAccountId] = useState('');
    const { busy, decide } = useMovementDecision();

    useEffect(() => {
        if (!open) return;
        let active = true;
        setAccounts(null);
        setAccountId('');
        loadTransferAccountsAction()
            .then(result => active && setAccounts(result))
            .catch(() => active && setAccounts([]));
        return () => {
            active = false;
        };
    }, [open]);

    const options = useMemo(
        () => (accounts ? orderedOptions(movement, accounts) : []),
        [accounts, movement],
    );
    const outgoing = movement.direction === 'OUT';

    const submit = async () => {
        const settled = await decide(
            () => registerMovementTransferAction(movement.id, accountId),
            'Transferência registrada.',
        );
        if (settled) onClose();
    };

    return (
        <Dialog open={open} onOpenChange={next => !next && onClose()}>
            <DialogContent className={MODAL_CLASS}>
                <DialogHeader className="space-y-0.5">
                    <DialogTitle className="font-display text-xl font-bold tracking-tight">
                        Registrar como transferência
                    </DialogTitle>
                    <DialogDescription className="text-sm">
                        {outgoing
                            ? 'Saída: o Kontal debita a conta escolhida e credita o caixa do banco. Não vira despesa.'
                            : 'Entrada: o Kontal debita o caixa do banco e credita a conta escolhida. Não vira receita.'}
                    </DialogDescription>
                </DialogHeader>
                {accounts === null ? (
                    <p className="text-muted-foreground text-sm">Carregando…</p>
                ) : (
                    <div className="space-y-4">
                        <PillCombobox
                            label="Conta do outro lado"
                            name="accountId"
                            value={accountId}
                            onChange={setAccountId}
                            options={options}
                            className={FILTER_PILL_CLASS}
                            disabled={busy}
                        />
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
                                disabled={busy || accountId === ''}
                                onClick={() => void submit()}
                            >
                                Registrar
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
