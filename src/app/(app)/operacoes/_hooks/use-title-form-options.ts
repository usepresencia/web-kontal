'use client';

import { getTitleFormOptionsAction, type TitleFormOptions } from '@/actions/titles';
import { useBusyFlag } from '@/lib/_components/busy-provider';
import { useEffect, useState } from 'react';

const EMPTY_OPTIONS: TitleFormOptions = {
    parties: [],
    presets: [],
    destinationAccounts: [],
    financialAccounts: [],
};

/** Carrega as opções do formulário de título do tipo informado sempre que o modal abre. */
export function useTitleFormOptions(open: boolean, type: 'INCOME' | 'EXPENSE') {
    const [options, setOptions] = useState<TitleFormOptions | null>(null);
    useBusyFlag(open && options === null, 'Carregando…');

    useEffect(() => {
        if (!open) return;
        let active = true;
        setOptions(null);
        getTitleFormOptionsAction(type)
            .then(result => active && setOptions(result))
            .catch(() => active && setOptions(EMPTY_OPTIONS));
        return () => {
            active = false;
        };
    }, [open, type]);

    return options;
}
