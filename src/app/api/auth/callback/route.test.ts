import { WebAuthError, type WebAuthErrorCode } from '@usepresencia/auth/web';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP, auth, cookie } from '../_utils/test-support';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/web-auth', () => ({ webAuth: () => auth }));

const { GET } = await import('./route');

const request = () =>
    new NextRequest('http://interno:3000/api/auth/callback?code=segredo&state=abc', {
        headers: { cookie: '__Host-web-kontal-tx-1=liga; __Host-kontal-tenant=empresa' },
    });
const finished = {
    sessionId: 'sessao',
    cookies: [
        cookie('__Host-web-kontal-session', 'sessao', 1_209_600),
        cookie('__Host-web-kontal-tx-1', '', 0),
    ],
};

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', APP);
    auth.finishLogin.mockResolvedValue(finished);
});

describe('GET /api/auth/callback', () => {
    it('conclui pelo endereço público, com os cookies da requisição', async () => {
        const response = await GET(request());
        expect(auth.finishLogin).toHaveBeenCalledWith({
            callbackUrl: `${APP}/api/auth/callback?code=segredo&state=abc`,
            cookies: { '__Host-web-kontal-tx-1': 'liga', '__Host-kontal-tenant': 'empresa' },
        });
        expect(response.headers.get('location')).toBe(`${APP}/`);
        expect(response.cookies.get('__Host-web-kontal-session')?.value).toBe('sessao');
        expect(response.headers.get('set-cookie')).toContain('__Host-kontal-tenant=;');
    });

    it('guarda a página pedida para depois da escolha da empresa', async () => {
        auth.finishLogin.mockResolvedValue({ ...finished, returnTo: '/operacoes/pagar?x=1' });
        const response = await GET(request());
        expect(response.cookies.get('__Host-kontal-return')?.value).toBe('/operacoes/pagar?x=1');
        expect(response.headers.get('set-cookie')).toContain('Max-Age=600');
    });

    it.each([undefined, '/', '/empresa', '/convites', '/convites/abc'])(
        'não guarda %s, que não depende de empresa',
        async returnTo => {
            auth.finishLogin.mockResolvedValue({ ...finished, returnTo });
            const response = await GET(request());
            expect(response.cookies.get('__Host-kontal-return')).toBeUndefined();
        },
    );

    it('volta ao caminho pedido antes do login', async () => {
        auth.finishLogin.mockResolvedValue({ ...finished, returnTo: '/convites/abc' });
        const response = await GET(request());
        expect(response.headers.get('location')).toBe(`${APP}/convites/abc`);
    });

    it.each<[WebAuthErrorCode, string]>([
        ['LOGIN_INVALID', '/erro-de-acesso?motivo=login'],
        ['ACCESS_DENIED', '/acesso-negado'],
        ['AUTH_UNAVAILABLE', '/erro-de-acesso?motivo=indisponivel'],
    ])('em %s leva a %s sem mexer nos cookies', async (code, target) => {
        auth.finishLogin.mockRejectedValue(new WebAuthError(code));
        const response = await GET(request());
        expect(response.headers.get('location')).toBe(APP + target);
        expect(response.headers.get('set-cookie')).toBeNull();
    });
});
