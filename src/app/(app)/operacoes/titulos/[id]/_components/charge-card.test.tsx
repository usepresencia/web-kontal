// @vitest-environment jsdom
import {
    cancelChargeAction,
    createChargeAction,
    simulateAsaasPaymentAction,
} from '@/actions/asaas';
import type { Charge } from '@/lib/api/schemas/asaas';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChargeCard } from './charge-card';

vi.mock('@/actions/asaas', () => ({
    createChargeAction: vi.fn(),
    cancelChargeAction: vi.fn(),
    simulateAsaasPaymentAction: vi.fn(),
}));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const TITLE = '11111111-1111-4111-8111-111111111111';
const charge = (overrides: Partial<Charge> = {}): Charge => ({
    id: '22222222-2222-4222-8222-222222222222',
    titleId: TITLE,
    status: 'PENDING',
    methods: ['PIX', 'BOLETO'],
    billingType: null,
    amount: '1000.00',
    link: 'https://app.kontal.test/pagar/token-publico',
    outdated: false,
    lastError: null,
    ...overrides,
});
const base = { titleId: TITLE, titleStatus: 'OPEN' as const, canCharge: true, dev: false };

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('ChargeCard', () => {
    it('sem cobrança oferece gerar, quando a integração está ativa', async () => {
        vi.mocked(createChargeAction).mockResolvedValue({ ok: true, data: charge() });
        render(<ChargeCard {...base} charge={null} />);
        fireEvent.click(screen.getByRole('button', { name: 'Gerar cobrança' }));
        await waitFor(() => expect(createChargeAction).toHaveBeenCalledWith(TITLE));
        expect(refresh).toHaveBeenCalled();
    });

    it('sem integração ou com o título já baixado não mostra nada', () => {
        const { container, rerender } = render(
            <ChargeCard {...base} charge={null} canCharge={false} />,
        );
        expect(container.textContent).toBe('');
        rerender(<ChargeCard {...base} charge={null} titleStatus="SETTLED" />);
        expect(container.textContent).toBe('');
    });

    it('mostra o estado, o meio, o valor e o link da cobrança', () => {
        render(<ChargeCard {...base} charge={charge({ billingType: 'PIX' })} />);
        expect(screen.getByText(/Aguardando pagamento/)).toBeDefined();
        expect(screen.getByText(/PIX/)).toBeDefined();
        expect(screen.getByText(/1\.000,00/)).toBeDefined();
        expect((screen.getByLabelText('Link de pagamento') as HTMLInputElement).value).toBe(
            'https://app.kontal.test/pagar/token-publico',
        );
    });

    it('sem meio definido, diz que o cliente escolhe', () => {
        render(<ChargeCard {...base} charge={charge()} />);
        expect(screen.getByText(/o cliente escolhe/i)).toBeDefined();
    });

    it('cancela só depois de confirmar', async () => {
        vi.mocked(cancelChargeAction).mockResolvedValue({ ok: true });
        render(<ChargeCard {...base} charge={charge()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Cancelar cobrança' }));
        expect(cancelChargeAction).not.toHaveBeenCalled();
        const dialog = await screen.findByRole('alertdialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar cobrança' }));
        await waitFor(() => expect(cancelChargeAction).toHaveBeenCalledWith(TITLE));
    });

    it('cobrança cancelada pode ser gerada de novo', async () => {
        vi.mocked(createChargeAction).mockResolvedValue({ ok: true, data: charge() });
        render(<ChargeCard {...base} charge={charge({ status: 'CANCELLED' })} />);
        expect(screen.queryByRole('button', { name: 'Cancelar cobrança' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Gerar cobrança' }));
        await waitFor(() => expect(createChargeAction).toHaveBeenCalled());
    });

    it('avisa quando a cobrança ficou desatualizada ou deu erro', () => {
        render(
            <ChargeCard
                {...base}
                charge={charge({ outdated: true, lastError: 'Asaas: recusou' })}
            />,
        );
        expect(screen.getByText(/desatualizada/i)).toBeDefined();
        expect(screen.getByText(/Asaas: recusou/)).toBeDefined();
    });

    it('a simulação de pagamento só existe em desenvolvimento', async () => {
        const { rerender } = render(<ChargeCard {...base} charge={charge()} />);
        expect(screen.queryByRole('button', { name: 'Simular pagamento' })).toBeNull();
        vi.mocked(simulateAsaasPaymentAction).mockResolvedValue({
            ok: true,
            data: { status: 'RECEIVED', settled: true },
        });
        rerender(<ChargeCard {...base} charge={charge()} dev />);
        fireEvent.change(screen.getByLabelText('Juros simulados (R$)'), {
            target: { value: '12,5' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Simular pagamento' }));
        await waitFor(() =>
            expect(simulateAsaasPaymentAction).toHaveBeenCalledWith(TITLE, { interestValue: 12.5 }),
        );
    });
});
