'use client';

import { createTitleAction } from '@/actions/titles';
import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    MODAL_CLASS,
} from '@/lib/_components/ui/dialog';
import { entryLabels } from '@/lib/_utils/title-labels';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTitleFormOptions } from '../_hooks/use-title-form-options';
import { TitleForm } from './title-form';
import { TitleFormGate } from './title-form-gate';

type NewTitleDialogProps = {
    type: 'INCOME' | 'EXPENSE';
    /** Abre o cadastro de saldo inicial (implantação) no lugar do título comum. */
    opening?: boolean;
};

/** Botão que abre em modal o cadastro de título ("Novo pagamento", "Novo recebimento") ou de saldo inicial, com as opções carregadas ao abrir. */
export function NewTitleDialog({ type, opening = false }: NewTitleDialogProps) {
    const [open, setOpen] = useState(false);
    const options = useTitleFormOptions(open, type);
    const label = opening ? entryLabels(type).opening : entryLabels(type).create;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant={opening ? 'outline' : 'default'}>
                    <Plus aria-hidden="true" />
                    {label}
                </Button>
            </DialogTrigger>
            <DialogContent className={MODAL_CLASS}>
                <DialogHeader className="space-y-0.5">
                    <DialogTitle className="font-display text-xl font-bold tracking-tight">
                        {label}
                    </DialogTitle>
                    <DialogDescription className="text-sm">
                        {opening
                            ? type === 'EXPENSE'
                                ? 'Registre a despesa que já existia antes de usar o sistema.'
                                : 'Registre o saldo que já existia antes de usar o sistema.'
                            : 'Cadastre o título e, se quiser, já registre a transação.'}
                    </DialogDescription>
                </DialogHeader>
                <TitleFormGate
                    options={options}
                    type={type}
                    presetsDescription="Cadastre um histórico padrão antes de criar títulos."
                >
                    {loaded => (
                        <TitleForm
                            action={createTitleAction}
                            type={type}
                            parties={loaded.parties}
                            presets={loaded.presets}
                            destinationAccounts={loaded.destinationAccounts}
                            financialAccounts={loaded.financialAccounts}
                            opening={opening}
                            chargeOptions={loaded.charge}
                            onSuccess={() => setOpen(false)}
                        />
                    )}
                </TitleFormGate>
            </DialogContent>
        </Dialog>
    );
}
