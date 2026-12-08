import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const apiFetch = vi.fn();
const apiFetchAllPages = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch, apiFetchAllPages }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const { ApiError } = await import('@/lib/api/errors');
const actions = await import('./asaas');

const TITLE = '3f1c2b4e-5a6d-4e7f-8a9b-0c1d2e3f4a5b';
beforeEach(() => vi.clearAllMocks());

describe('erros do Asaas nas ações', () => {
    it('Asaas fora do ar (502) vira mensagem para o usuário, sem travar a tela', async () => {
        apiFetch.mockRejectedValue(
            new ApiError(502, 'ASAAS_REQUEST_FAILED', 'Não foi possível falar com o Asaas agora.'),
        );
        await expect(actions.createChargeAction(TITLE)).resolves.toEqual({
            ok: false,
            message: 'Não foi possível falar com o Asaas agora.',
        });
        await expect(actions.cancelChargeAction(TITLE)).resolves.toEqual({
            ok: false,
            message: 'Não foi possível falar com o Asaas agora.',
        });
    });

    it('integração sem chave de criptografia (503) também vira mensagem', async () => {
        apiFetch.mockRejectedValue(
            new ApiError(503, 'ASAAS_NOT_CONFIGURED', 'Integração indisponível.'),
        );
        await expect(actions.testAsaasAction()).resolves.toEqual({
            ok: false,
            message: 'Integração indisponível.',
        });
    });

    it('resposta inesperada da API não vaza o texto técnico', async () => {
        apiFetch.mockRejectedValue(
            new ApiError(502, 'INVALID_RESPONSE', 'Resposta inesperada de /x'),
        );
        const result = await actions.createChargeAction(TITLE);
        expect(result).toEqual({ ok: false, message: 'Não foi possível gerar a cobrança.' });
    });

    it('erro que não é da API sobe, para o redirecionamento de sessão funcionar', async () => {
        apiFetch.mockRejectedValue(new Error('NEXT_REDIRECT'));
        await expect(actions.createChargeAction(TITLE)).rejects.toThrow('NEXT_REDIRECT');
        await expect(actions.loadPendingOptionsAction(TITLE)).rejects.toThrow('NEXT_REDIRECT');
    });

    it('opções de pendência indisponíveis por erro da API viram null', async () => {
        apiFetch.mockRejectedValue(new ApiError(404, 'CHARGE_NOT_FOUND', 'x'));
        await expect(actions.loadPendingOptionsAction(TITLE)).resolves.toBeNull();
    });
});

describe('pendências sem correção por conta', () => {
    const PENDING = '55555555-5555-4555-8555-555555555555';

    it('dispensa chamando a API e devolve ok', async () => {
        apiFetch.mockResolvedValue(undefined);
        await expect(actions.dismissPendingAction(PENDING)).resolves.toEqual({ ok: true });
        expect(apiFetch.mock.calls[0][0]).toBe(
            `/company/integrations/asaas/pending/${PENDING}/dismiss`,
        );
        expect(apiFetch.mock.calls[0][2]).toMatchObject({ method: 'POST' });
    });

    it('tenta de novo e devolve quantas baixas saíram', async () => {
        apiFetch.mockResolvedValue({ settled: 1, stillPending: 0 });
        await expect(actions.retryPendingAction(PENDING)).resolves.toEqual({
            ok: true,
            data: { settled: 1, stillPending: 0 },
        });
    });

    it('recusa identificador que não é UUID sem chamar a API', async () => {
        await expect(actions.dismissPendingAction('../x')).resolves.toMatchObject({ ok: false });
        await expect(actions.retryPendingAction('../x')).resolves.toMatchObject({ ok: false });
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

describe('conta de tarifas da integração', () => {
    const FEE = '44444444-4444-4444-8444-444444444444';

    it('atualiza com a conta de tarifas ou com null para limpar', async () => {
        apiFetch.mockResolvedValue({});
        await actions.updateAsaasAction({ feeAccountId: FEE });
        await actions.updateAsaasAction({ feeAccountId: null });
        expect(apiFetch.mock.calls[0][2]).toEqual({
            method: 'PATCH',
            body: { feeAccountId: FEE },
        });
        expect(apiFetch.mock.calls[1][2]).toEqual({
            method: 'PATCH',
            body: { feeAccountId: null },
        });
    });

    it('recusa conta que não é UUID sem chamar a API', async () => {
        await expect(actions.updateAsaasAction({ feeAccountId: 'x' })).resolves.toMatchObject({
            ok: false,
        });
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('as opções são só contas analíticas, ativas e de despesa', async () => {
        const account = (id: string, patch: Record<string, unknown>) => ({
            id,
            code: '4.1',
            name: 'Conta',
            accountType: 'ANALYTIC',
            isActive: true,
            nature: 'EXPENSE',
            ...patch,
        });
        apiFetchAllPages.mockResolvedValue([
            account('a1', { name: 'Tarifas' }),
            account('a2', { nature: 'ASSET' }),
            account('a3', { accountType: 'SYNTHETIC' }),
            account('a4', { isActive: false }),
        ]);
        await expect(actions.loadAsaasFeeAccountOptionsAction()).resolves.toEqual([
            { value: 'a1', label: '4.1 Tarifas' },
        ]);
    });
});
