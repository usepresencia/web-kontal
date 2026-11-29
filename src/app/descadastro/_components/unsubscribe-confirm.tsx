'use client';

import { confirmUnsubscribeAction } from '@/actions/unsubscribe';
import { Button } from '@/lib/_components/ui/button';
import { useState } from 'react';

/** Confirmação do descadastro de e-mail: nada acontece até o clique. */
export function UnsubscribeConfirm({ token, partyName }: { token: string; partyName: string }) {
    const [state, setState] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');

    if (state === 'done')
        return (
            <p className="text-foreground text-base">
                Pronto. Você não receberá mais estes avisos por e-mail.
            </p>
        );
    return (
        <div className="space-y-4">
            <p className="text-muted-foreground text-sm">
                Deseja deixar de receber os avisos de vencimento por e-mail em nome de{' '}
                <b className="text-foreground">{partyName}</b>?
            </p>
            {state === 'error' && (
                <p role="alert" className="text-destructive text-sm">
                    Não foi possível concluir. Tente novamente em instantes.
                </p>
            )}
            <Button
                type="button"
                disabled={state === 'pending'}
                onClick={async () => {
                    setState('pending');
                    const result = await confirmUnsubscribeAction(token);
                    setState(result.ok ? 'done' : 'error');
                }}
            >
                Deixar de receber
            </Button>
        </div>
    );
}
