import { WebAuthError } from '@usepresencia/auth/web';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP, auth, cookie } from '../_utils/test-support';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/web-auth', () => ({ webAuth: () => auth }));

const { GET } = await import('./route');

const request = (query = '', headers: Record<string, string> = {}) =>
    new NextRequest(`http://interno:3000/api/auth/login${query}`, { headers });
const started = {
    url: 'https://auth.test/authorize?state=abc',
    cookie: cookie('__Host-web-kontal-tx-1', 'liga', 600),
};

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', APP);
    auth.startLogin.mockResolvedValue(started);
});

describe('GET /api/auth/login', () => {
    it('leva ao auth e grava o cookie da transação', async () => {
        const response = await GET(request('?returnTo=%2Fhome%3Fx%3D1'));
        expect(auth.startLogin).toHaveBeenCalledWith({ returnTo: '/home?x=1' });
        expect(response.headers.get('location')).toBe(started.url);
        expect(response.cookies.get('__Host-web-kontal-tx-1')?.value).toBe('liga');
    });

    it('prefere o retorno guardado em cookie e o apaga', async () => {
        const response = await GET(
            request('?returnTo=%2Fhome', {
                cookie: '__Host-kontal-return=%2Fconvites%2Fabc',
            }),
        );
        expect(auth.startLogin).toHaveBeenCalledWith({ returnTo: '/convites/abc' });
        expect(response.headers.get('set-cookie')).toContain('__Host-kontal-return=;');
    });

    it('avisa a indisponibilidade quando o auth não responde', async () => {
        auth.startLogin.mockRejectedValue(new WebAuthError('AUTH_UNAVAILABLE'));
        const response = await GET(request());
        expect(response.headers.get('location')).toBe(`${APP}/erro-de-acesso?motivo=indisponivel`);
    });
});
