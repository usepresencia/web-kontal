'use client';

import { removeTitleAction } from '@/actions/titles';
import { useBusyRun } from '@/lib/_components/busy-provider';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { notifyResult } from '@/lib/_utils/notify';
import { SUCCESS } from '@/lib/_utils/toast-messages';
import type { Title } from '@/lib/api/schemas/title';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

/** Botão de excluir da linha da lista, com confirmação; título com baixas ou em período fechado é recusado. */
export function DeleteTitleRowButton({ title }: { title: Title }) {
    const run = useBusyRun();
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Excluir ${title.description}`}
                onClick={() => setOpen(true)}
            >
                <Trash2 className="size-4" aria-hidden="true" />
            </Button>
            <ConfirmationDialog
                open={open}
                onOpenChange={setOpen}
                title="Excluir título"
                description={`Excluir "${title.description}"? Títulos com transações ou em período fechado não podem ser excluídos.`}
                confirmLabel="Excluir"
                variant="destructive"
                onConfirm={async () => {
                    const result = await run(
                        () => removeTitleAction(title.id),
                        'Excluindo título…',
                    );
                    notifyResult(result, SUCCESS.titleDeleted, 'Não foi possível excluir.');
                    setOpen(false);
                }}
            />
        </>
    );
}
