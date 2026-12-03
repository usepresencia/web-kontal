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

describe('proxy: robôs de pré-visualização de link', () => {
    const WHATSAPP = 'WhatsApp/2.23.20.0 A';
    const bot = (path: string, userAgent = WHATSAPP, cookie?: string) =>
        new NextRequest(APP + path, {
            headers: { 'user-agent': userAgent, ...(cookie ? { cookie } : {}) },
        });

    it.each(['/home', '/meu-perfil?secao=notificacoes', '/operacoes/titulos/abc', '/'])(
        '%s serve a página de pré-visualização no lugar do login',
        path => {
            const response = proxy(bot(path));
            expect(response.status).toBe(200);
            expect(response.headers.get('location')).toBeNull();
            expect(response.headers.get('x-middleware-rewrite')).toBe(`${APP}/previa`);
        },
    );

    it('mantém os cabeçalhos de segurança na página de pré-visualização', () => {
        const response = proxy(bot('/home'));
        expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
        expect(response.headers.get('x-middleware-request-x-nonce')).toBeTruthy();
    });

    it.each(['facebookexternalhit/1.1', 'TelegramBot (like TwitterBot)', 'Twitterbot/1.0'])(
        'vale também para %s',
        userAgent => {
            expect(proxy(bot('/home', userAgent)).headers.get('x-middleware-rewrite')).toBe(
                `${APP}/previa`,
            );
        },
    );

    it('não muda as páginas públicas', () => {
        const response = proxy(bot('/pagar/token-publico'));
        expect(response.headers.get('x-middleware-rewrite')).toBeNull();
        expect(response.status).toBe(200);
    });

    it('não muda a página para quem tem sessão', () => {
        const response = proxy(bot('/home', WHATSAPP, '__Host-web-kontal-session=abc'));
        expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    });

    it('segue mandando o navegador comum ao login', () => {
        const response = proxy(bot('/home', 'Mozilla/5.0 (Macintosh) Chrome/126.0 Safari/537.36'));
        expect(response.status).toBe(307);
        expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    });
});
