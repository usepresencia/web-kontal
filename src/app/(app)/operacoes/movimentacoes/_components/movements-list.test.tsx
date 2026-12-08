import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MovementsList } from './movements-list';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/actions/bank-movements', () => ({
    ignoreMovementAction: vi.fn(),
    linkMovementTitleAction: vi.fn(),
    registerMovementFeeAction: vi.fn(),
    createMovementTitleAction: vi.fn(),
    registerMovementTransferAction: vi.fn(),
    loadTransferAccountsAction: vi.fn(async () => []),
}));
vi.mock('../../_hooks/use-title-form-options', () => ({ useTitleFormOptions: () => null }));

const base: Omit<BankMovement, 'id'> = {
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '10.00',
    direction: 'IN',
    kind: 'PAYMENT',
    method: null,
    counterparty: { name: 'A', document: null },
    description: '',
    pendingReason: 'NO_MATCH',
    suggestions: null,
};

describe('MovementsList', () => {
    it('vazia explica que o Kontal concilia sozinho', () => {
        const markup = renderToStaticMarkup(<MovementsList movements={[]} />);
        expect(markup).toContain('Nenhuma movimentação pendente');
        expect(markup).toContain('concilia o que consegue sozinho');
    });

    it('com pendências mostra um cartão por movimentação', () => {
        const markup = renderToStaticMarkup(
            <MovementsList
                movements={[
                    { ...base, id: '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b' },
                    { ...base, id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d' },
                ]}
            />,
        );
        expect(markup.match(/<li/g)).toHaveLength(2);
        expect(markup).not.toContain('Nenhuma movimentação pendente');
    });
});
