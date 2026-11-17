import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';

const request = (path: string) => new NextRequest(`https://kontal.web.presencia.com.br${path}`);

describe('proxy: rotas públicas sem sessão', () => {
    it.each([
        '/robots.txt',
        '/api/health',
        '/acesso-negado',
        '/sso-callback',
        '/acesso-email',
        '/pagar/token-publico',
        '/simulacao/asaas/pay_1',
        '/convites/token-do-convite',
        '/sessao-expirada',
    ])('%s não redireciona para o login', path => {
        expect(proxy(request(path)).status).toBe(200);
    });

    it.each(['/', '/home', '/operacoes/pagar', '/convites'])(
        '%s redireciona para a sessão expirada',
        path => {
            const response = proxy(request(path));
            expect(response.status).toBe(307);
            expect(response.headers.get('location')).toBe(
                'https://kontal.web.presencia.com.br/api/session/expired',
            );
        },
    );
});
