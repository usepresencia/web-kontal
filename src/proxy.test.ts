import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy } from './proxy';

const APP = 'https://kontal.web.presencia.com.br';
const request = (path: string, cookie?: string) =>
    new NextRequest(APP + path, { headers: cookie ? { cookie } : {} });

beforeEach(() => {
    vi.stubEnv('APP_URL', APP);
    vi.stubEnv('AUTH_CLIENT_ID', 'web-kontal');
});

describe('proxy: rotas públicas sem sessão', () => {
    it.each([
        '/robots.txt',
        '/api/health',
        '/api/auth/login',
        '/api/auth/callback',
        '/acesso-negado',
        '/erro-de-acesso',
        '/sessao-expirada',
        '/descadastro',
        '/pagar/token-publico',
        '/simulacao/asaas/pay_1',
        '/design',
        '/convites/token-do-convite',
    ])('%s não redireciona para o login', path => {
        expect(proxy(request(path)).status).toBe(200);
    });
});

describe('proxy: páginas protegidas', () => {
    it.each([
        ['/', '%2F'],
        ['/home?x=1', '%2Fhome%3Fx%3D1'],
        ['/operacoes/pagar', '%2Foperacoes%2Fpagar'],
        ['/convites', '%2Fconvites'],
        ['/acesso-email', '%2Facesso-email'],
        ['/sso-callback', '%2Fsso-callback'],
    ])('%s vai ao login guardando o caminho e descartando o fragmento', (path, returnTo) => {
        const response = proxy(request(path));
        expect(response.status).toBe(307);
        expect(response.headers.get('location')).toBe(
            `${APP}/api/auth/login?returnTo=${returnTo}#entrar`,
        );
    });

    it('informa o caminho da página ao servidor, sem aceitar o do navegador', () => {
        const response = proxy(
            new NextRequest(`${APP}/home?x=1`, {
                headers: { cookie: '__Host-web-kontal-session=abc', 'x-kontal-path': '/forjado' },
            }),
        );
        expect(response.headers.get('x-middleware-request-x-kontal-path')).toBe('/home?x=1');
    });

    it('passa com o cookie da sessão', () => {
        const response = proxy(request('/home', '__Host-web-kontal-session=abc'));
        expect(response.status).toBe(200);
    });
});
