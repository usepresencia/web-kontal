import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { choosePayMethodAction, resolvePayLinkAction } from './pay-link';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/config/env', () => ({ kontalApiUrl: () => 'https://api.kontal.test/api/v1' }));

const TOKEN = 'Zm9v-YmFy_MTIzNDU2Nzg5MDEyMzQ1Njc4OTAxMjM';
const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});
const json = (body: unknown, status = 200) =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('resolvePayLinkAction', () => {
    it('devolve o estado do link, sem login', async () => {
        fetchMock.mockReturnValue(
            json({ state: 'CHOOSE', companyName: 'Acme', amount: '150.00', methods: ['PIX'] }),
        );
        await expect(resolvePayLinkAction(TOKEN)).resolves.toMatchObject({
            state: 'CHOOSE',
            methods: ['PIX'],
        });
        expect(fetchMock).toHaveBeenCalledWith(
            `https://api.kontal.test/api/v1/public/pay/${TOKEN}`,
            expect.objectContaining({ cache: 'no-store' }),
        );
        expect(fetchMock.mock.calls[0][1].headers).toBeUndefined();
    });

    it.each([
        ['token com formato inválido', '../../auth/me'],
        ['token curto demais', 'abc'],
    ])('recusa %s sem chamar a API', async (_name, token) => {
        await expect(resolvePayLinkAction(token)).resolves.toEqual({ state: 'UNAVAILABLE' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('erro de rede ou resposta estranha vira indisponível', async () => {
        fetchMock.mockRejectedValueOnce(new Error('rede'));
        await expect(resolvePayLinkAction(TOKEN)).resolves.toEqual({ state: 'UNAVAILABLE' });
        fetchMock.mockReturnValueOnce(json({ lixo: true }));
        await expect(resolvePayLinkAction(TOKEN)).resolves.toEqual({ state: 'UNAVAILABLE' });
    });
});

describe('choosePayMethodAction', () => {
    it('envia o meio e devolve o link de pagamento', async () => {
        fetchMock.mockReturnValue(json({ url: 'https://www.asaas.com/i/abc' }));
        await expect(choosePayMethodAction(TOKEN, 'PIX')).resolves.toEqual({
            ok: true,
            url: 'https://www.asaas.com/i/abc',
        });
        expect(fetchMock).toHaveBeenCalledWith(
            `https://api.kontal.test/api/v1/public/pay/${TOKEN}/method`,
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ method: 'PIX' }) }),
        );
    });

    it('só aceita endereço http ou https vindo da API', async () => {
        fetchMock.mockReturnValue(json({ url: 'javascript:alert(1)' }));
        await expect(choosePayMethodAction(TOKEN, 'PIX')).resolves.toEqual({ ok: false });
    });

    it('recusa meio desconhecido e API que falha', async () => {
        await expect(choosePayMethodAction(TOKEN, 'DINHEIRO' as never)).resolves.toEqual({
            ok: false,
        });
        expect(fetchMock).not.toHaveBeenCalled();
        fetchMock.mockReturnValue(json({}, 400));
        await expect(choosePayMethodAction(TOKEN, 'PIX')).resolves.toEqual({ ok: false });
    });
});
