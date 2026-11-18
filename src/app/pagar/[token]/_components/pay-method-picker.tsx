'use client';

import { choosePayMethodAction } from '@/actions/pay-link';
import { ASAAS_METHOD_LABELS } from '@/lib/_utils/asaas-labels';
import { formatAmount } from '@/lib/_utils/money';
import { formatDate } from '@/lib/_utils/title-labels';
import type { AsaasMethod } from '@/lib/api/schemas/asaas';
import { isWebAddress } from '@/lib/security/web-address';
import { useState } from 'react';

/** Página do cliente: mostra a cobrança e deixa escolher entre os meios que a empresa aceita. */
export function PayMethodPicker({
    token,
    companyName,
    description,
    amount,
    dueDate,
    methods,
}: {
    token: string;
    companyName?: string;
    description?: string;
    amount?: string;
    dueDate?: string;
    methods: AsaasMethod[];
}) {
    const [pending, setPending] = useState<AsaasMethod | null>(null);
    const [failed, setFailed] = useState(false);

    const choose = async (method: AsaasMethod) => {
        setPending(method);
        setFailed(false);
        const result = await choosePayMethodAction(token, method);
        if (result.ok && isWebAddress(result.url)) {
            window.location.assign(result.url);
            return;
        }
        setPending(null);
        setFailed(true);
    };

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                {companyName && <p className="text-muted-foreground text-sm">{companyName}</p>}
                {description && <p className="text-lg font-semibold">{description}</p>}
                {amount && (
                    <p className="text-foreground text-2xl font-bold">{formatAmount(amount)}</p>
                )}
                {dueDate && (
                    <p className="text-muted-foreground text-sm">Vence em {formatDate(dueDate)}</p>
                )}
            </div>
            <div className="space-y-2">
                <p className="text-muted-foreground text-sm">Como você prefere pagar?</p>
                {methods.map(method => (
                    <button
                        key={method}
                        type="button"
                        disabled={pending !== null}
                        onClick={() => void choose(method)}
                        className="bg-background hover:bg-background/70 focus-visible:ring-ring w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold outline-none focus-visible:ring-2 disabled:opacity-60"
                    >
                        {ASAAS_METHOD_LABELS[method]}
                    </button>
                ))}
            </div>
            {failed && (
                <p role="alert" className="text-destructive text-sm">
                    Não foi possível abrir o pagamento agora. Tente novamente em instantes.
                </p>
            )}
        </div>
    );
}
