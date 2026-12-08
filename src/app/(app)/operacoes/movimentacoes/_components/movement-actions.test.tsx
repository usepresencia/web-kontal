// @vitest-environment jsdom
import {
    ignoreMovementAction,
    linkMovementTitleAction,
    registerMovementFeeAction,
} from '@/actions/bank-movements';
import { notify } from '@/lib/_utils/notify';
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MovementActions } from './movement-actions';

vi.mock('@/actions/bank-movements', () => ({
    ignoreMovementAction: vi.fn(),
    linkMovementTitleAction: vi.fn(),
    registerMovementFeeAction: vi.fn(),
    createMovementTitleAction: vi.fn(),
    registerMovementTransferAction: vi.fn(),
    loadTransferAccountsAction: vi.fn(async () => []),
}));
vi.mock('../../_hooks/use-title-form-options', () => ({ useTitleFormOptions: () => null }));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const ID = '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
const TITLE = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const movement = (patch: Partial<BankMovement> = {}): BankMovement => ({
    id: ID,
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '150.00',
    direction: 'IN',
    kind: 'PAYMENT',
    method: 'PIX',
    counterparty: { name: 'Maria', document: null },
    description: '',
    pendingReason: 'AMBIGUOUS',
    suggestions: {
        titles: [
            {
                id: TITLE,
                description: 'Mensalidade',
                remaining: '150.00',
                expirationDate: '2026-12-20',
            },
        ],
        presets: [],
        accounts: [],
    },
    ...patch,
});

/** Botão dentro do diálogo de confirmação aberto. */
const inDialog = async (name: string) =>
    within(await screen.findByRole('alertdialog')).getByRole('button', { name });

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('MovementActions', () => {
    it('título sugerido vincula sem perguntar o meio quando o banco o trouxe', async () => {
        vi.mocked(linkMovementTitleAction).mockResolvedValue({ ok: true });
        render(<MovementActions movement={movement()} />);
        expect(screen.getByText(/Mensalidade · R\$\s*150,00 · vence 20\/12\/2026/)).toBeDefined();
        fireEvent.click(screen.getByRole('button', { name: 'Vincular' }));
        await waitFor(() =>
            expect(linkMovementTitleAction).toHaveBeenCalledWith(ID, { titleId: TITLE }),
        );
        await waitFor(() => expect(refresh).toHaveBeenCalled());
        expect(notify).toHaveBeenCalledWith('success', 'Movimentação vinculada ao título.');
    });

    it('sem meio no banco, pede o meio e envia paymentMethod', async () => {
        vi.mocked(linkMovementTitleAction).mockResolvedValue({ ok: true });
        render(<MovementActions movement={movement({ method: null })} />);
        fireEvent.click(screen.getByRole('button', { name: 'Vincular' }));
        expect(linkMovementTitleAction).not.toHaveBeenCalled();
        const confirm = screen.getByRole('button', { name: 'Confirmar vínculo' });
        expect((confirm as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Meio de pagamento' }));
        fireEvent.click(await screen.findByRole('option', { name: 'Pix' }));
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar vínculo' }));
        await waitFor(() =>
            expect(linkMovementTitleAction).toHaveBeenCalledWith(ID, {
                titleId: TITLE,
                paymentMethod: 'PIX',
            }),
        );
    });

    it('registrar como tarifa só aparece em saída e só chama depois da confirmação', async () => {
        vi.mocked(registerMovementFeeAction).mockResolvedValue({ ok: true });
        const { unmount } = render(<MovementActions movement={movement()} />);
        expect(screen.queryByRole('button', { name: 'Registrar como tarifa' })).toBeNull();
        unmount();
        render(<MovementActions movement={movement({ direction: 'OUT' })} />);
        fireEvent.click(screen.getByRole('button', { name: 'Registrar como tarifa' }));
        expect(registerMovementFeeAction).not.toHaveBeenCalled();
        fireEvent.click(await inDialog('Registrar'));
        await waitFor(() => expect(registerMovementFeeAction).toHaveBeenCalledWith(ID));
        await waitFor(() => expect(refresh).toHaveBeenCalled());
    });

    it('ignorar pede confirmação antes de chamar a ação', async () => {
        vi.mocked(ignoreMovementAction).mockResolvedValue({ ok: true });
        render(<MovementActions movement={movement()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Ignorar' }));
        expect(ignoreMovementAction).not.toHaveBeenCalled();
        fireEvent.click(await inDialog('Ignorar'));
        await waitFor(() => expect(ignoreMovementAction).toHaveBeenCalledWith(ID));
    });

    it('estorno só oferece Ignorar', () => {
        render(
            <MovementActions
                movement={movement({ kind: 'REFUND', direction: 'OUT', pendingReason: 'REFUND' })}
            />,
        );
        expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual([
            'Ignorar',
        ]);
    });

    it('movimentação já resolvida mostra a mensagem e recarrega a lista', async () => {
        vi.mocked(ignoreMovementAction).mockResolvedValue({
            ok: false,
            message: 'A movimentação já foi resolvida.',
            reload: true,
        });
        render(<MovementActions movement={movement({ suggestions: null })} />);
        fireEvent.click(screen.getByRole('button', { name: 'Ignorar' }));
        fireEvent.click(await inDialog('Ignorar'));
        await waitFor(() =>
            expect(notify).toHaveBeenCalledWith('error', 'A movimentação já foi resolvida.'),
        );
        expect(refresh).toHaveBeenCalled();
    });

    it('tarifa sem conta configurada mostra a mensagem da API e não recarrega', async () => {
        vi.mocked(registerMovementFeeAction).mockResolvedValue({
            ok: false,
            message: 'Configure a conta de tarifas antes de registrar tarifas.',
            reload: false,
        });
        render(<MovementActions movement={movement({ direction: 'OUT', suggestions: null })} />);
        fireEvent.click(screen.getByRole('button', { name: 'Registrar como tarifa' }));
        fireEvent.click(await inDialog('Registrar'));
        await waitFor(() =>
            expect(notify).toHaveBeenCalledWith(
                'error',
                'Configure a conta de tarifas antes de registrar tarifas.',
            ),
        );
        expect(refresh).not.toHaveBeenCalled();
    });

    it('desabilita os botões enquanto a ação roda', async () => {
        let finish: (value: { ok: true }) => void = () => {};
        vi.mocked(linkMovementTitleAction).mockReturnValue(
            new Promise(resolve => {
                finish = resolve;
            }),
        );
        render(<MovementActions movement={movement()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Vincular' }));
        await waitFor(() =>
            expect(
                (screen.getByRole('button', { name: 'Ignorar' }) as HTMLButtonElement).disabled,
            ).toBe(true),
        );
        finish({ ok: true });
        await waitFor(() =>
            expect(
                (screen.getByRole('button', { name: 'Ignorar' }) as HTMLButtonElement).disabled,
            ).toBe(false),
        );
    });

    it('oferece criar título e registrar como transferência, menos no estorno e em transferência sem conta', () => {
        const names = (patch: Partial<BankMovement>) => {
            const { unmount } = render(<MovementActions movement={movement(patch)} />);
            const labels = screen.getAllByRole('button').map(button => button.textContent);
            unmount();
            return labels;
        };
        expect(names({ suggestions: null })).toEqual([
            'Criar título',
            'Registrar como transferência',
            'Ignorar',
        ]);
        expect(names({ suggestions: null, pendingReason: 'TRANSFER_ACCOUNT_NEEDED' })).toEqual([
            'Registrar como transferência',
            'Ignorar',
        ]);
        expect(names({ kind: 'REFUND', pendingReason: 'REFUND', suggestions: null })).toEqual([
            'Ignorar',
        ]);
    });
});
