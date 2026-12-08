import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MovementCard } from './movement-card';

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

const movement = (patch: Partial<BankMovement> = {}): BankMovement => ({
    id: '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b',
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '150.00',
    direction: 'IN',
    kind: 'PAYMENT',
    method: 'PIX',
    counterparty: { name: 'Maria Exemplo', document: '52998224725' },
    description: 'Cobrança recebida',
    pendingReason: 'PAYER_UNKNOWN',
    suggestions: null,
    ...patch,
});

const html = (patch?: Partial<BankMovement>) =>
    renderToStaticMarkup(
        <ul>
            <MovementCard movement={movement(patch)} />
        </ul>,
    );

describe('MovementCard', () => {
    it('entrada mostra pagador, valor em reais, a data do dia e o motivo', () => {
        const markup = html();
        expect(markup).toContain('Pagador: Maria Exemplo');
        expect(markup).toMatch(/R\$\s*150,00/);
        expect(markup).toContain('08/12/2026');
        expect(markup).toContain('Pagador não encontrado no cadastro');
        expect(markup).toContain('Cobrança recebida');
    });

    it('mostra o selo do banco de origem e o omite quando a api não informa', () => {
        const html = (patch?: Partial<BankMovement>) =>
            renderToStaticMarkup(<MovementCard movement={movement(patch)} />);
        expect(html({ provider: 'ASAAS' })).toContain('>Asaas<');
        expect(html()).not.toContain('>Asaas<');
    });

    it('a data usa o dia da API, sem deslocar pelo fuso', () => {
        expect(html({ occurredAt: '2026-12-01T00:00:00.000Z' })).toContain('01/12/2026');
        expect(html({ occurredAt: '2026-12-31T23:59:59.000Z' })).toContain('31/12/2026');
    });

    it('saída mostra favorecido e o motivo em termos de favorecido', () => {
        const markup = html({ direction: 'OUT' });
        expect(markup).toContain('Favorecido: Maria Exemplo');
        expect(markup).toContain('Favorecido não encontrado no cadastro');
    });

    it('sem nome mostra "não identificado" do papel certo', () => {
        const none = { name: null, document: null };
        expect(html({ counterparty: none })).toContain('Pagador: Pagador não identificado');
        expect(html({ direction: 'OUT', counterparty: none })).toContain(
            'Favorecido: Favorecido não identificado',
        );
    });
});
