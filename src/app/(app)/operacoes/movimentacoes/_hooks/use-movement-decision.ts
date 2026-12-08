'use client';

import type { MovementActionResult } from '@/actions/bank-movements';
import { notify } from '@/lib/_utils/notify';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * Executa uma decisão sobre a movimentação, avisa o resultado e atualiza a lista. `decide` devolve
 * `true` quando a movimentação saiu da pendência (decidida ou já resolvida por outro), para a tela
 * poder fechar o diálogo.
 */
export function useMovementDecision() {
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    const decide = async (
        task: () => Promise<MovementActionResult>,
        success: string,
    ): Promise<boolean> => {
        setBusy(true);
        try {
            const result = await task();
            if (result.ok) notify('success', success);
            else notify('error', result.message);
            const settled = result.ok || result.reload;
            if (settled) router.refresh();
            return settled;
        } finally {
            setBusy(false);
        }
    };

    return { busy, decide };
}
