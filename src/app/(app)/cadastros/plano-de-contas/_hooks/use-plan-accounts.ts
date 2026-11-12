'use client';

import { getPlanAccountsAction } from '@/actions/billing';
import type { BillingAccount } from '@/lib/api/schemas/billing';
import { useEffect, useState } from 'react';

/** Contas do plano informado, ou `null` enquanto carregam; recarrega quando o plano ou a chave mudam. */
export function usePlanAccounts(planId: string | undefined, reloadKey?: string) {
    const [accounts, setAccounts] = useState<BillingAccount[] | null>(null);
    useEffect(() => {
        if (!planId) return;
        let active = true;
        setAccounts(null);
        getPlanAccountsAction(planId)
            .then(items => active && setAccounts(items))
            .catch(() => active && setAccounts([]));
        return () => {
            active = false;
        };
    }, [planId, reloadKey]);
    return [accounts, setAccounts] as const;
}
