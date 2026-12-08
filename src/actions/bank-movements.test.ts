import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const apiFetch = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch }));
const loadAsaasAccountOptionsAction = vi.fn();
vi.mock('@/actions/asaas', () => ({ loadAsaasAccountOptionsAction }));
const revalidatePath = vi.fn();
vi.mock('next/cache', () => ({ revalidatePath }));

const { ApiError } = await import('@/lib/api/errors');
const actions = await import('./bank-movements');

const ID = '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
const OTHER = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
beforeEach(() => vi.clearAllMocks());

const movement = {
    id: ID,
    occurredAt: '2026-12-08T00:00:00.000Z',
    amount: '150.00',
    direction: 'IN',
    kind: 'PAYMENT',
    method: null,
    counterparty: { name: null, document: null },
    description: '',
    pendingReason: 'PAYER_UNKNOWN',
    suggestions: null,
};

describe('loadBankMovementsAction', () => {
    it('lê a lista pelo schema da conciliação', async () => {
        apiFetch.mockResolvedValue([movement]);
        await expect(actions.loadBankMovementsAction()).resolves.toEqual([movement]);
        expect(apiFetch.mock.calls[0][0]).toBe('/company/bank-movements');
        const schema = apiFetch.mock.calls[0][1];
        expect(schema.safeParse([movement]).success).toBe(true);
        expect(
            schema.safeParse([
                {
                    ...movement,
                    suggestions: {
                        titles: [],
                        presets: [],
                        accounts: [{ id: OTHER, name: 'Banco', code: '1.1' }],
                    },
                },
            ]).success,
        ).toBe(true);
        expect(schema.safeParse([{ ...movement, pendingReason: 'OUTRO' }]).success).toBe(false);
        expect(schema.safeParse([{ ...movement, amount: undefined }]).success).toBe(false);
    });
});

describe('decisões sobre a movimentação', () => {
    it.each([
        ['ignore', () => actions.ignoreMovementAction(ID), undefined],
        ['register-fee', () => actions.registerMovementFeeAction(ID), undefined],
        [
            'register-transfer',
            () => actions.registerMovementTransferAction(ID, OTHER),
            { accountId: OTHER },
        ],
        [
            'link-title',
            () => actions.linkMovementTitleAction(ID, { titleId: OTHER }),
            { titleId: OTHER },
        ],
        [
            'link-title',
            () => actions.linkMovementTitleAction(ID, { titleId: OTHER, paymentMethod: 'PIX' }),
            { titleId: OTHER, paymentMethod: 'PIX' },
        ],
        [
            'create-title',
            () => actions.createMovementTitleAction(ID, { partyId: OTHER, presetId: OTHER }),
            { partyId: OTHER, presetId: OTHER },
        ],
    ])('%s chama o caminho e o corpo certos e revalida as telas', async (action, run, body) => {
        apiFetch.mockResolvedValue(undefined);
        await expect(run()).resolves.toEqual({ ok: true });
        expect(apiFetch.mock.calls[0][0]).toBe(`/company/bank-movements/${ID}/${action}`);
        expect(apiFetch.mock.calls[0][2]).toEqual({
            method: 'POST',
            ...(body === undefined ? {} : { body }),
        });
        expect(revalidatePath).toHaveBeenCalledWith('/operacoes/movimentacoes');
        expect(revalidatePath).toHaveBeenCalledWith('/operacoes');
    });

    it('recusa id ou conta que não é UUID sem chamar a API', async () => {
        for (const result of [
            await actions.ignoreMovementAction('../x'),
            await actions.registerMovementFeeAction('../x'),
            await actions.registerMovementTransferAction(ID, 'nao-uuid'),
            await actions.linkMovementTitleAction(ID, { titleId: 'x' }),
            await actions.createMovementTitleAction(ID, { partyId: OTHER, presetId: 'x' }),
            await actions.linkMovementTitleAction(ID, {
                titleId: OTHER,
                paymentMethod: 'TROCA' as never,
            }),
        ])
            expect(result).toMatchObject({ ok: false });
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('movimentação já resolvida pede para recarregar a lista', async () => {
        apiFetch.mockRejectedValue(
            new ApiError(409, 'BANK_MOVEMENT_NOT_PENDING', 'A movimentação já foi resolvida.'),
        );
        await expect(actions.ignoreMovementAction(ID)).resolves.toEqual({
            ok: false,
            message: 'A movimentação já foi resolvida.',
            reload: true,
        });
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it.each([
        [400, 'ASAAS_ACCOUNT_INVALID', 'Configure a conta de tarifas antes de registrar tarifas.'],
        [409, 'PERIOD_CLOSED', 'O período contábil está fechado.'],
        [400, 'VALIDATION_ERROR', 'O banco não informou o meio de pagamento; escolha um.'],
    ])('%s %s mostra a mensagem da API sem recarregar', async (status, code, message) => {
        apiFetch.mockRejectedValue(new ApiError(status, code, message));
        await expect(actions.registerMovementFeeAction(ID)).resolves.toEqual({
            ok: false,
            message,
            reload: false,
        });
    });

    it('erro 5xx fora da conciliação vira mensagem genérica', async () => {
        apiFetch.mockRejectedValue(new ApiError(500, 'INTERNAL', 'stack interna'));
        await expect(actions.registerMovementFeeAction(ID)).resolves.toEqual({
            ok: false,
            message: 'Não foi possível registrar a tarifa.',
            reload: false,
        });
    });

    it('erro que não é da API sobe, para o redirecionamento de sessão não ser engolido', async () => {
        apiFetch.mockRejectedValue(new Error('NEXT_REDIRECT'));
        await expect(actions.ignoreMovementAction(ID)).rejects.toThrow('NEXT_REDIRECT');
    });
});

describe('loadTransferAccountsAction', () => {
    it('devolve as contas analíticas, ativas e de ativo', async () => {
        loadAsaasAccountOptionsAction.mockResolvedValue([{ value: OTHER, label: '1.3 Poupança' }]);
        await expect(actions.loadTransferAccountsAction()).resolves.toEqual([
            { value: OTHER, label: '1.3 Poupança' },
        ]);
    });
});
