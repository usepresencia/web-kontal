import { ApiError } from '@/lib/api/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiFetch = vi.fn();
const unstableRethrow = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }));
vi.mock('next/navigation', () => ({
    unstable_rethrow: (error: unknown) => unstableRethrow(error),
}));

import { loadPlanLabel } from './subscription';

beforeEach(() => {
    apiFetch.mockReset();
    unstableRethrow.mockReset();
});

describe('loadPlanLabel', () => {
    it('devolve o nome do plano da assinatura', async () => {
        apiFetch.mockResolvedValue({ plan: 'business', status: 'active' });
        await expect(loadPlanLabel()).resolves.toBe('Kontal Empresa');
        expect(apiFetch.mock.calls[0]?.[0]).toBe('/company/subscription');
    });

    it('devolve undefined sem assinatura', async () => {
        apiFetch.mockResolvedValue({ plan: null, status: null });
        await expect(loadPlanLabel()).resolves.toBeUndefined();
    });

    it('devolve undefined quando a API falha', async () => {
        apiFetch.mockRejectedValue(new ApiError(500, 'INTERNAL', 'falhou'));
        await expect(loadPlanLabel()).resolves.toBeUndefined();
    });

    it('não engole o redirecionamento do Next', async () => {
        const redirect = new Error('NEXT_REDIRECT');
        apiFetch.mockRejectedValue(redirect);
        unstableRethrow.mockImplementation(error => {
            throw error;
        });
        await expect(loadPlanLabel()).rejects.toBe(redirect);
    });
});
