'use client';

import { useBusyFlag } from '@/lib/_components/busy-provider';
import { notify } from '@/lib/_utils/notify';
import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Preenche só o que o usuário não digitou: um campo é trocado se estiver vazio ou se ainda tem o
 * valor que uma consulta anterior pôs nele. Chaves que o formulário não tem são ignoradas.
 */
export function mergeLookup<T extends Record<string, string>>(
    current: T,
    fetched: Record<string, string>,
    previouslyFilled: Record<string, string>,
): { values: T; filled: Record<string, string> } {
    const values: Record<string, string> = { ...current };
    const filled: Record<string, string> = {};
    for (const [key, value] of Object.entries(fetched)) {
        if (!(key in current) || !value) continue;
        if (current[key] === '' || current[key] === previouslyFilled[key]) {
            values[key] = value;
            filled[key] = value;
        }
    }
    return { values: values as T, filled };
}

interface BrasilApiLookupConfig<D> {
    digitsLength: number;
    busyMessage: string;
    notFoundMessage: string;
    fetchData: (digits: string) => Promise<D | null>;
    flatten: (data: D) => Record<string, string>;
}

/**
 * Consulta um documento na BrasilAPI quando o número fica completo e preenche os campos vazios do
 * formulário. Respostas de uma consulta anterior são descartadas e uma consulta que falha pode ser repetida.
 */
export function useBrasilApiLookup<T extends Record<string, string>, D>(
    initialValue: string | undefined,
    setValues: Dispatch<SetStateAction<T>>,
    config: BrasilApiLookupConfig<D>,
) {
    const { digitsLength, busyMessage, notFoundMessage, fetchData, flatten } = config;
    const [loading, setLoading] = useState(false);
    useBusyFlag(loading, busyMessage);
    const lastQueried = useRef((initialValue ?? '').replace(/\D/g, ''));
    const latest = useRef(0);
    const filled = useRef<Record<string, string>>({});

    return useCallback(
        (digits: string) => {
            if (digits.length !== digitsLength || digits === lastQueried.current) return;
            latest.current += 1;
            const ticket = latest.current;
            setLoading(true);
            void fetchData(digits)
                .then(data => {
                    if (ticket !== latest.current) return;
                    if (!data) {
                        notify('error', notFoundMessage);
                        return;
                    }
                    lastQueried.current = digits;
                    const fetched = flatten(data);
                    const previous = filled.current;
                    setValues(current => {
                        const merged = mergeLookup(current, fetched, previous);
                        filled.current = { ...previous, ...merged.filled };
                        return merged.values;
                    });
                })
                .finally(() => {
                    if (ticket === latest.current) setLoading(false);
                });
        },
        [setValues, digitsLength, notFoundMessage, fetchData, flatten],
    );
}
