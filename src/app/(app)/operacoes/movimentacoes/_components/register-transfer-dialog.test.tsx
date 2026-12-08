// @vitest-environment jsdom
import {
    loadTransferAccountsAction,
    registerMovementTransferAction,
} from '@/actions/bank-movements';
import { notify } from '@/lib/_utils/notify';
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterTransferDialog } from './register-transfer-dialog';

vi.mock('@/actions/bank-movements', () => ({
    loadTransferAccountsAction: vi.fn(),
    registerMovementTransferAction: vi.fn(),
}));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const ID = '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
const SAVINGS = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const STOCK = '11111111-1111-4111-8111-111111111111';
const movement = (patch: Partial<BankMovement> = {}): BankMovement => ({
    id: ID,
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '300.00',
    direction: 'OUT',
    kind: 'PAYMENT',
    method: 'PIX',
    counterparty: { name: 'Empresa', document: '45723174000110' },
    description: '',
    pendingReason: 'TRANSFER_ACCOUNT_NEEDED',
    suggestions: {
        titles: [],
        presets: [],
        accounts: [{ id: SAVINGS, name: 'Aplicação financeira', code: '1.3' }],
    },
    ...patch,
});

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(loadTransferAccountsAction).mockResolvedValue([
        { value: STOCK, label: '1.4 Estoque' },
        { value: SAVINGS, label: '1.3 Aplicação financeira' },
    ]);
});
afterEach(cleanup);

const open = (patch?: Partial<BankMovement>, onClose = vi.fn()) =>
    render(<RegisterTransferDialog movement={movement(patch)} open onClose={onClose} />);

describe('RegisterTransferDialog', () => {
    it('explica o lançamento de saída e o de entrada', async () => {
        open();
        expect(await screen.findByText(/debita a conta escolhida e credita o caixa/)).toBeDefined();
        cleanup();
        open({ direction: 'IN' });
        expect(await screen.findByText(/debita o caixa do banco e credita a conta/)).toBeDefined();
    });

    it('lista as contas sugeridas antes das demais e sem repetir', async () => {
        open();
        fireEvent.click(await screen.findByRole('button', { name: 'Conta do outro lado' }));
        const options = await screen.findAllByRole('option');
        expect(options.map(option => option.textContent?.trim())).toEqual([
            expect.stringContaining('1.3 Aplicação financeira'),
            expect.stringContaining('1.4 Estoque'),
        ]);
    });

    it('não envia sem escolher a conta; escolhida, envia e fecha', async () => {
        vi.mocked(registerMovementTransferAction).mockResolvedValue({ ok: true });
        const onClose = vi.fn();
        open(undefined, onClose);
        const submit = await screen.findByRole('button', { name: 'Registrar' });
        expect((submit as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Conta do outro lado' }));
        fireEvent.click(await screen.findByRole('option', { name: /1\.3 Aplicação financeira/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
        await waitFor(() =>
            expect(registerMovementTransferAction).toHaveBeenCalledWith(ID, SAVINGS),
        );
        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(refresh).toHaveBeenCalled();
        expect(notify).toHaveBeenCalledWith('success', 'Transferência registrada.');
    });

    it.each([
        ['ASAAS_ACCOUNT_INVALID', 'Escolha uma conta diferente do caixa do banco.'],
        ['PERIOD_CLOSED', 'O período contábil está fechado.'],
    ])('erro %s mostra a mensagem da API e mantém o diálogo aberto', async (_code, message) => {
        vi.mocked(registerMovementTransferAction).mockResolvedValue({
            ok: false,
            message,
            reload: false,
        });
        const onClose = vi.fn();
        open(undefined, onClose);
        await screen.findByRole('button', { name: 'Registrar' });
        fireEvent.click(screen.getByRole('button', { name: 'Conta do outro lado' }));
        fireEvent.click(await screen.findByRole('option', { name: /1\.4 Estoque/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
        await waitFor(() => expect(notify).toHaveBeenCalledWith('error', message));
        expect(onClose).not.toHaveBeenCalled();
        expect(refresh).not.toHaveBeenCalled();
    });
});
