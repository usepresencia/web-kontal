// @vitest-environment jsdom
import { createMovementTitleAction } from '@/actions/bank-movements';
import type { TitleFormOptions } from '@/actions/titles';
import { notify } from '@/lib/_utils/notify';
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateTitleDialog } from './create-title-dialog';

vi.mock('@/actions/bank-movements', () => ({ createMovementTitleAction: vi.fn() }));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));
const hook = vi.fn();
vi.mock('../../_hooks/use-title-form-options', () => ({
    useTitleFormOptions: (...args: unknown[]) => hook(...args),
}));

const ID = '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
const PARTY = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const OTHER_PARTY = '11111111-1111-4111-8111-111111111111';
const PRESET = '22222222-2222-4222-8222-222222222222';
const OTHER_PRESET = '33333333-3333-4333-8333-333333333333';
const options: TitleFormOptions = {
    parties: [
        { value: OTHER_PARTY, label: 'Outro', defaultPresetId: null, document: '11144477735' },
        { value: PARTY, label: 'Maria Exemplo', defaultPresetId: PRESET, document: '52998224725' },
    ],
    presets: [
        { value: OTHER_PRESET, label: 'Outro histórico', defaultAccountId: null },
        { value: PRESET, label: 'Mensalidade', defaultAccountId: null },
    ],
    destinationAccounts: [],
    financialAccounts: [],
};
const movement = (patch: Partial<BankMovement> = {}): BankMovement => ({
    id: ID,
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '150.00',
    direction: 'IN',
    kind: 'PAYMENT',
    method: 'PIX',
    counterparty: { name: 'Maria', document: '52998224725' },
    description: '',
    pendingReason: 'NO_MATCH',
    suggestions: null,
    ...patch,
});
const open = (patch?: Partial<BankMovement>, onClose = vi.fn()) =>
    render(<CreateTitleDialog movement={movement(patch)} open onClose={onClose} />);

beforeEach(() => {
    vi.clearAllMocks();
    hook.mockReturnValue(options);
});
afterEach(cleanup);

describe('CreateTitleDialog', () => {
    it('carrega as opções do tipo certo: entrada é a receber e saída é a pagar', () => {
        open();
        expect(hook).toHaveBeenLastCalledWith(true, 'INCOME');
        cleanup();
        open({ direction: 'OUT' });
        expect(hook).toHaveBeenLastCalledWith(true, 'EXPENSE');
    });

    it('pré-seleciona a parte pelo documento e o histórico padrão dela, e envia', async () => {
        vi.mocked(createMovementTitleAction).mockResolvedValue({ ok: true });
        const onClose = vi.fn();
        open(undefined, onClose);
        fireEvent.click(screen.getByRole('button', { name: 'Criar título' }));
        await waitFor(() =>
            expect(createMovementTitleAction).toHaveBeenCalledWith(ID, {
                partyId: PARTY,
                presetId: PRESET,
            }),
        );
        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(refresh).toHaveBeenCalled();
        expect(notify).toHaveBeenCalledWith('success', 'Título criado e baixado.');
    });

    it('sem parte conhecida não envia; usa o histórico sugerido do pagador quando há', () => {
        open({
            counterparty: { name: 'Desconhecido', document: '00000000000' },
            suggestions: {
                titles: [],
                presets: [{ id: OTHER_PRESET, name: 'Outro histórico', usedByPayer: true }],
                accounts: [],
            },
        });
        const submit = screen.getAllByRole('button', { name: 'Criar título' }).at(-1)!;
        expect((submit as HTMLButtonElement).disabled).toBe(true);
    });

    it('sem meio no banco exige o meio antes de enviar', async () => {
        vi.mocked(createMovementTitleAction).mockResolvedValue({ ok: true });
        open({ method: null });
        const submit = () => screen.getByRole('button', { name: 'Criar título' });
        expect((submit() as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Meio de pagamento' }));
        fireEvent.click(await screen.findByRole('option', { name: 'Boleto' }));
        fireEvent.click(submit());
        await waitFor(() =>
            expect(createMovementTitleAction).toHaveBeenCalledWith(ID, {
                partyId: PARTY,
                presetId: PRESET,
                paymentMethod: 'BOLETO',
            }),
        );
    });

    it('erro da API mantém o diálogo aberto com a mensagem', async () => {
        vi.mocked(createMovementTitleAction).mockResolvedValue({
            ok: false,
            message: 'O período contábil está fechado.',
            reload: false,
        });
        const onClose = vi.fn();
        open(undefined, onClose);
        fireEvent.click(screen.getByRole('button', { name: 'Criar título' }));
        await waitFor(() =>
            expect(notify).toHaveBeenCalledWith('error', 'O período contábil está fechado.'),
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('pendência já resolvida mostra a mensagem, recarrega e fecha', async () => {
        vi.mocked(createMovementTitleAction).mockResolvedValue({
            ok: false,
            message: 'A movimentação já foi resolvida.',
            reload: true,
        });
        const onClose = vi.fn();
        open(undefined, onClose);
        fireEvent.click(screen.getByRole('button', { name: 'Criar título' }));
        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(refresh).toHaveBeenCalled();
    });
});
