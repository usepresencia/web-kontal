import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmUnsubscribeAction, describeUnsubscribeAction } from './unsubscribe';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/config/env', () => ({ kontalApiUrl: () => 'https://api.kontal.test/api/v1' }));

const TOKEN = 'eyJwIjoicCJ9.c2lnbmF0dXJl';
const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('describeUnsubscribeAction', () => {
    it('devolve o nome da contraparte de um link válido', async () => {
        fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ partyName: 'Acme Comércio' }), { status: 200 }),
        );
        expect(await describeUnsubscribeAction(TOKEN)).toEqual({
            ok: true,
            partyName: 'Acme Comércio',
        });
        expect(fetchMock).toHaveBeenCalledWith(
            `https://api.kontal.test/api/v1/public/consent/unsubscribe/${TOKEN}`,
            expect.objectContaining({ cache: 'no-store' }),
        );
    });
    it('trata link recusado pela API como inválido', async () => {
        fetchMock.mockResolvedValue(new Response('{}', { status: 400 }));
        expect(await describeUnsubscribeAction(TOKEN)).toEqual({ ok: false });
    });
    it.each(['', 'sem-ponto', '../x', 'a.b.c', 'x'.repeat(700)])(
        'nem chama a API com o token malformado "%s"',
        async token => {
            expect(await describeUnsubscribeAction(token)).toEqual({ ok: false });
            expect(fetchMock).not.toHaveBeenCalled();
        },
    );
    it('uma falha de rede vira link inválido, sem estourar', async () => {
        fetchMock.mockRejectedValue(new Error('offline'));
        expect(await describeUnsubscribeAction(TOKEN)).toEqual({ ok: false });
    });
});

describe('confirmUnsubscribeAction', () => {
    it('descadastra pelo POST público', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        expect(await confirmUnsubscribeAction(TOKEN)).toEqual({ ok: true });
        expect(fetchMock).toHaveBeenCalledWith(
            `https://api.kontal.test/api/v1/public/consent/unsubscribe/${TOKEN}`,
            expect.objectContaining({ method: 'POST' }),
        );
    });
    it('informa quando a API recusa', async () => {
        fetchMock.mockResolvedValue(new Response('{}', { status: 400 }));
        expect(await confirmUnsubscribeAction(TOKEN)).toEqual({ ok: false });
    });
});
