import { WebAuthError } from '@usepresencia/auth/web';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

vi.mock('server-only', () => ({}));

const jar = new Map<string, string>();
const remove = vi.fn();
let path = '';
vi.mock('next/headers', () => ({
    cookies: async () => ({
        get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
        set: remove,
        delete: remove,
    }),
    headers: async () => new Headers(path ? { 'x-kontal-path': path } : {}),
}));
vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));

const auth = { sessionCookieName: 'web-kontal-session', getAccessToken: vi.fn() };
vi.mock('@/lib/auth/web-auth', () => ({ webAuth: () => auth }));

const { apiFetch } = await import('./client');
const { requireSession } = await import('@/lib/auth/session');

const reply = (status: number, body: unknown = {}) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));
const schema = z.object({ ok: z.boolean() });

beforeEach(() => {
    vi.clearAllMocks();
    jar.clear();
    path = '';
    jar.set('web-kontal-session', 'sessao');
    jar.set('kontal-tenant', 'empresa');
    vi.stubEnv('KONTAL_API_URL', 'http://api.test');
    vi.stubEnv('APP_URL', 'http://localhost:3002');
    auth.getAccessToken.mockResolvedValue('token-da-sessao');
});
afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
    it('envia o token da sessão e a empresa ativa', async () => {
        const fetch = reply(200, { ok: true });
        vi.stubGlobal('fetch', fetch);
        await expect(apiFetch('/titles', schema)).resolves.toEqual({ ok: true });
        expect(auth.getAccessToken).toHaveBeenCalledWith('sessao');
        expect(fetch).toHaveBeenCalledWith(
            'http://api.test/titles',
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: 'Bearer token-da-sessao',
                    'X-Tenant-Id': 'empresa',
                }),
            }),
        );
    });

    it('aceita resposta 200 sem corpo quando o schema espera undefined', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(null, { status: 200 })),
        );
        await expect(apiFetch('/company/bank-movements/x/link-title', z.undefined())).resolves.toBe(
            undefined,
        );
    });

    it('vai à sessão expirada quando ela acabou, sem chamar a API', async () => {
        const fetch = reply(200);
        vi.stubGlobal('fetch', fetch);
        auth.getAccessToken.mockRejectedValue(new WebAuthError('SESSION_ENDED'));
        await expect(apiFetch('/titles', schema)).rejects.toThrow('REDIRECT:/sessao-expirada');
        expect(fetch).not.toHaveBeenCalled();
    });

    it('vai à sessão expirada sem cookie de sessão', async () => {
        jar.delete('web-kontal-session');
        auth.getAccessToken.mockRejectedValue(new WebAuthError('SESSION_ENDED'));
        await expect(apiFetch('/titles', schema)).rejects.toThrow('REDIRECT:/sessao-expirada');
        expect(auth.getAccessToken).toHaveBeenCalledWith(undefined);
    });

    it('informa indisponibilidade sem encerrar a sessão', async () => {
        const fetch = reply(200);
        vi.stubGlobal('fetch', fetch);
        auth.getAccessToken.mockRejectedValue(new WebAuthError('AUTH_UNAVAILABLE'));
        await expect(apiFetch('/titles', schema)).rejects.toMatchObject({
            status: 503,
            code: 'AUTH_UNAVAILABLE',
        });
        expect(fetch).not.toHaveBeenCalled();
        expect(remove).not.toHaveBeenCalled();
    });

    it('leva consigo a página atual ao reiniciar o login', async () => {
        path = '/operacoes/pagar?x=1';
        auth.getAccessToken.mockRejectedValue(new WebAuthError('SESSION_ENDED'));
        await expect(apiFetch('/titles', schema)).rejects.toThrow(
            'REDIRECT:/sessao-expirada?returnTo=%2Foperacoes%2Fpagar%3Fx%3D1',
        );
    });

    it('guarda a página atual quando a API recusa o token', async () => {
        path = '/home';
        vi.stubGlobal('fetch', reply(401));
        await expect(apiFetch('/titles', schema)).rejects.toThrow(
            'REDIRECT:/sessao-expirada?motivo=recusada&returnTo=%2Fhome',
        );
    });

    it('não reinicia o login quando a API recusa o token', async () => {
        vi.stubGlobal('fetch', reply(401));
        await expect(apiFetch('/titles', schema)).rejects.toThrow(
            'REDIRECT:/sessao-expirada?motivo=recusada',
        );
    });

    it('leva à escolha da empresa quando a API a exige', async () => {
        jar.delete('kontal-tenant');
        vi.stubGlobal('fetch', reply(403, { code: 'TENANT_REQUIRED', message: 'Falta.' }));
        await expect(apiFetch('/titles', schema)).rejects.toThrow('REDIRECT:/api/tenant');
    });

    it('leva a acesso negado quem a API não autoriza', async () => {
        vi.stubGlobal('fetch', reply(403));
        await expect(requireSession()).rejects.toThrow('REDIRECT:/acesso-negado');
    });
});
