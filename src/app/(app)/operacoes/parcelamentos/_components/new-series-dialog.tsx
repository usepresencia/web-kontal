'use client';

import { createTitleAction } from '@/actions/titles';
import { TitleTypeToggle, type TitleType } from '@/lib/_components/transactions/title-type-toggle';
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
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { TitleForm } from '../../_components/title-form';
import { TitleFormGate } from '../../_components/title-form-gate';
import { useTitleFormOptions } from '../../_hooks/use-title-form-options';

/** Botão "Novo parcelamento": abre em modal o cadastro de um parcelamento ou recorrência, a pagar ou a receber. */
export function NewSeriesDialog() {
    const [open, setOpen] = useState(false);
    const [type, setType] = useState<TitleType>('EXPENSE');
    const options = useTitleFormOptions(open, type);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus aria-hidden="true" />
                    Novo parcelamento
                </Button>
            </DialogTrigger>
            <DialogContent className={MODAL_CLASS}>
                <DialogHeader className="space-y-0.5">
                    <DialogTitle className="font-display text-xl font-bold tracking-tight">
                        Novo parcelamento
                    </DialogTitle>
                    <DialogDescription className="text-sm">
                        Cadastre um título parcelado ou recorrente; as ocorrências são geradas
                        automaticamente.
                    </DialogDescription>
                </DialogHeader>
                <TitleTypeToggle value={type} onChange={setType} />
                <TitleFormGate
                    options={options}
                    type={type}
                    presetsDescription="Cadastre um histórico padrão antes de criar parcelamentos."
                >
                    {loaded => (
                        <TitleForm
                            key={type}
                            action={createTitleAction}
                            type={type}
                            parties={loaded.parties}
                            presets={loaded.presets}
                            destinationAccounts={loaded.destinationAccounts}
                            series
                            onSuccess={() => setOpen(false)}
                        />
                    )}
                </TitleFormGate>
            </DialogContent>
        </Dialog>
    );
}
