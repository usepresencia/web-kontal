// @vitest-environment jsdom
import type { MovementActionResult } from '@/actions/bank-movements';
import { notify } from '@/lib/_utils/notify';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMovementDecision } from './use-movement-decision';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const decideWith = async (result: MovementActionResult) => {
    const { result: hook } = renderHook(() => useMovementDecision());
    let settled = false;
    await act(async () => {
        settled = await hook.current.decide(() => Promise.resolve(result), 'Feito.');
    });
    return { settled, busy: hook.current.busy };
};

describe('useMovementDecision', () => {
    beforeEach(() => vi.clearAllMocks());

    it('sucesso avisa, atualiza a lista e conclui', async () => {
        expect(await decideWith({ ok: true })).toEqual({ settled: true, busy: false });
        expect(notify).toHaveBeenCalledWith('success', 'Feito.');
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('movimentação já resolvida por outro avisa o erro, atualiza e conclui', async () => {
        const result = await decideWith({ ok: false, message: 'Já resolvida.', reload: true });
        expect(result.settled).toBe(true);
        expect(notify).toHaveBeenCalledWith('error', 'Já resolvida.');
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('erro comum avisa sem atualizar nem concluir', async () => {
        const result = await decideWith({ ok: false, message: 'Falhou.', reload: false });
        expect(result.settled).toBe(false);
        expect(notify).toHaveBeenCalledWith('error', 'Falhou.');
        expect(refresh).not.toHaveBeenCalled();
    });
});
