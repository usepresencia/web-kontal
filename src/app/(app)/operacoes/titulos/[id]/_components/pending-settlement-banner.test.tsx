// @vitest-environment jsdom
import {
    dismissPendingAction,
    loadPendingOptionsAction,
    resolvePendingAction,
    retryPendingAction,
} from '@/actions/asaas';
import type { PendingOptions, PendingSettlement } from '@/lib/api/schemas/asaas';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PendingSettlementBanner } from './pending-settlement-banner';

vi.mock('@/actions/asaas', () => ({
    loadPendingOptionsAction: vi.fn(),
    resolvePendingAction: vi.fn(),
    dismissPendingAction: vi.fn(),
    retryPendingAction: vi.fn(),
}));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const PENDING_ID = '55555555-5555-4555-8555-555555555555';
const JUROS = '66666666-6666-4666-8666-666666666666';
const OUTRA = '77777777-7777-4777-8777-777777777777';
const pending = (overrides: Partial<PendingSettlement> = {}): PendingSettlement => ({
    id: PENDING_ID,
    titleId: '11111111-1111-4111-8111-111111111111',
    titleDescription: 'Mensalidade',
    presetId: '44444444-4444-4444-8444-444444444444',
    presetName: 'Vendas',
    reason: 'MISSING_ROLE',
    missingRole: 'interestIncome',
    message: 'Falta a conta de juros',
    amount: '1025.00',
    createdAt: '2026-11-14T10:00:00.000Z',
    ...overrides,
});
const options = (overrides: Partial<PendingOptions> = {}): PendingOptions => ({
    id: PENDING_ID,
    role: 'interestIncome',
    presetId: '44444444-4444-4444-8444-444444444444',
    presetName: 'Vendas',
    copiedFrom: null,
    candidates: [
        { accountId: JUROS, name: 'Juros recebidos', code: '3.2', score: 2 },
        { accountId: OUTRA, name: 'Receita diversa', code: '3.9', score: 0 },
    ],
    canCreateDefault: false,
    ...overrides,
});

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('PendingSettlementBanner', () => {
    it('sem pendências não mostra nada', () => {
        const { container } = render(<PendingSettlementBanner pending={[]} />);
        expect(container.textContent).toBe('');
    });

    it('sugere a conta com nome compatível e vincula com um clique', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(options());
        vi.mocked(resolvePendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
        render(<PendingSettlementBanner pending={[pending()]} />);
        expect(await screen.findByText(/Usar «Juros recebidos»/)).toBeDefined();
        fireEvent.click(screen.getByRole('button', { name: 'Usar essa conta' }));
        await waitFor(() =>
            expect(resolvePendingAction).toHaveBeenCalledWith({
                id: PENDING_ID,
                action: { type: 'LINK', accountId: JUROS },
                scope: 'PRESET',
            }),
        );
        expect(refresh).toHaveBeenCalled();
    });

    it('prefere o vínculo copiado de outro histórico padrão do plano', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(
            options({
                copiedFrom: {
                    presetId: '88888888-8888-4888-8888-888888888888',
                    presetName: 'Serviços',
                    accountId: OUTRA,
                },
            }),
        );
        render(<PendingSettlementBanner pending={[pending()]} />);
        expect(await screen.findByText(/Serviços/)).toBeDefined();
        vi.mocked(resolvePendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Usar essa conta' }));
        await waitFor(() =>
            expect(resolvePendingAction).toHaveBeenCalledWith(
                expect.objectContaining({ action: { type: 'LINK', accountId: OUTRA } }),
            ),
        );
    });

    it('aplica a todos os históricos do plano quando o dono escolhe', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(options());
        vi.mocked(resolvePendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
        render(<PendingSettlementBanner pending={[pending()]} />);
        await screen.findByRole('button', { name: 'Usar essa conta' });
        fireEvent.click(
            screen.getByRole('checkbox', { name: /todos os históricos padrão do plano/i }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Usar essa conta' }));
        await waitFor(() =>
            expect(resolvePendingAction).toHaveBeenCalledWith(
                expect.objectContaining({ scope: 'PLAN' }),
            ),
        );
    });

    it('oferece criar a conta padrão só quando a API permite', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(
            options({ candidates: [], canCreateDefault: true }),
        );
        vi.mocked(resolvePendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
        render(<PendingSettlementBanner pending={[pending()]} />);
        const create = await screen.findByRole('button', { name: 'Criar conta padrão' });
        fireEvent.click(create);
        await waitFor(() =>
            expect(resolvePendingAction).toHaveBeenCalledWith({
                id: PENDING_ID,
                action: { type: 'CREATE_DEFAULT' },
                scope: 'PRESET',
            }),
        );
    });

    it('sem sugestão de nome, não oferece "Usar essa conta"', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(
            options({
                candidates: [{ accountId: OUTRA, name: 'Receita diversa', code: '3.9', score: 0 }],
                canCreateDefault: true,
            }),
        );
        render(<PendingSettlementBanner pending={[pending()]} />);
        await screen.findByRole('button', { name: 'Criar conta padrão' });
        expect(screen.queryByRole('button', { name: 'Usar essa conta' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Escolher outra' })).toBeDefined();
    });

    it('pendências de outros motivos só explicam o que aconteceu', () => {
        render(
            <PendingSettlementBanner
                pending={[
                    pending({
                        reason: 'TITLE_NOT_OPEN',
                        missingRole: null,
                        message: 'O título já estava baixado.',
                    }),
                ]}
            />,
        );
        expect(screen.getByText(/Título já baixado/)).toBeDefined();
        expect(loadPendingOptionsAction).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Usar essa conta' })).toBeNull();
    });

    it('pendência sem correção por conta pode ser tentada de novo', async () => {
        vi.mocked(retryPendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
        render(
            <PendingSettlementBanner
                pending={[pending({ reason: 'PERIOD_CLOSED', missingRole: null })]}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        await waitFor(() => expect(retryPendingAction).toHaveBeenCalledWith(PENDING_ID));
        expect(refresh).toHaveBeenCalled();
    });

    it('avisa quando a baixa continua impossível depois de tentar de novo', async () => {
        vi.mocked(retryPendingAction).mockResolvedValue({
            ok: true,
            data: { settled: 0, stillPending: 1 },
        });
        render(
            <PendingSettlementBanner
                pending={[pending({ reason: 'PERIOD_CLOSED', missingRole: null })]}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect((await screen.findByRole('status')).textContent).toMatch(/ainda não foi possível/i);
    });

    it('o dono dispensa a pendência, e só depois de confirmar', async () => {
        vi.mocked(dismissPendingAction).mockResolvedValue({ ok: true });
        render(
            <PendingSettlementBanner
                pending={[pending({ reason: 'TITLE_NOT_OPEN', missingRole: null })]}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
        expect(dismissPendingAction).not.toHaveBeenCalled();
        const dialog = await screen.findByRole('alertdialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Dispensar' }));
        await waitFor(() => expect(dismissPendingAction).toHaveBeenCalledWith(PENDING_ID));
        expect(refresh).toHaveBeenCalled();
    });

    it('pendência de conta faltante não oferece dispensar', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(options());
        render(<PendingSettlementBanner pending={[pending()]} />);
        await screen.findByRole('button', { name: 'Usar essa conta' });
        expect(screen.queryByRole('button', { name: 'Dispensar aviso' })).toBeNull();
    });

    it('mostra o erro quando a correção falha', async () => {
        vi.mocked(loadPendingOptionsAction).mockResolvedValue(options());
        vi.mocked(resolvePendingAction).mockResolvedValue({
            ok: false,
            message: 'Conta inválida.',
        });
        render(<PendingSettlementBanner pending={[pending()]} />);
        fireEvent.click(await screen.findByRole('button', { name: 'Usar essa conta' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Conta inválida.');
    });
});
