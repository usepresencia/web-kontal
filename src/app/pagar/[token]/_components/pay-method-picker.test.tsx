// @vitest-environment jsdom
import { choosePayMethodAction } from '@/actions/pay-link';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PayMethodPicker } from './pay-method-picker';

vi.mock('@/actions/pay-link', () => ({ choosePayMethodAction: vi.fn() }));
const assign = vi.fn();
beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { assign });
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const props = {
    token: 'token-publico',
    companyName: 'Empresa Teste',
    description: 'Mensalidade',
    amount: '1000.00',
    dueDate: '2026-11-20',
    methods: ['PIX', 'BOLETO'] as ('PIX' | 'BOLETO')[],
};

describe('PayMethodPicker', () => {
    it('mostra a empresa, a descrição, o valor, o vencimento e só os meios permitidos', () => {
        render(<PayMethodPicker {...props} />);
        expect(screen.getByText(/Empresa Teste/)).toBeDefined();
        expect(screen.getByText(/Mensalidade/)).toBeDefined();
        expect(screen.getByText(/1\.000,00/)).toBeDefined();
        expect(screen.getByText(/20\/11\/2026/)).toBeDefined();
        expect(screen.getByRole('button', { name: /PIX/ })).toBeDefined();
        expect(screen.getByRole('button', { name: /Boleto/ })).toBeDefined();
        expect(screen.queryByRole('button', { name: /Cartão/ })).toBeNull();
    });

    it('escolher um meio leva ao pagamento', async () => {
        vi.mocked(choosePayMethodAction).mockResolvedValue({
            ok: true,
            url: 'https://www.asaas.com/i/abc',
        });
        render(<PayMethodPicker {...props} />);
        fireEvent.click(screen.getByRole('button', { name: /PIX/ }));
        await waitFor(() =>
            expect(choosePayMethodAction).toHaveBeenCalledWith('token-publico', 'PIX'),
        );
        await waitFor(() => expect(assign).toHaveBeenCalledWith('https://www.asaas.com/i/abc'));
    });

    it('mostra o erro e não navega quando a escolha falha', async () => {
        vi.mocked(choosePayMethodAction).mockResolvedValue({ ok: false });
        render(<PayMethodPicker {...props} />);
        fireEvent.click(screen.getByRole('button', { name: /Boleto/ }));
        expect(await screen.findByRole('alert')).toBeDefined();
        expect(assign).not.toHaveBeenCalled();
    });
});
