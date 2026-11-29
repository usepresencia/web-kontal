import { describe, expect, it } from 'vitest';
import { buildCsp, buildSecurityHeaders, styleNonceScript } from './csp';

describe('styleNonceScript', () => {
    class FakeElement {
        attrs: Record<string, string> = {};
        constructor(public tag: string) {}
        setAttribute(name: string, value: string) {
            this.attrs[name] = value;
        }
    }
    class FakeDocument {
        createElement(tag: string) {
            return new FakeElement(tag);
        }
    }

    const run = (nonce: string) => {
        const Document = class extends FakeDocument {};
        new Function('Document', styleNonceScript(nonce))(Document);
        return new Document();
    };

    it('põe o nonce em toda <style> criada', () => {
        const doc = run('abc');
        expect((doc.createElement('style') as FakeElement).attrs.nonce).toBe('abc');
        expect((doc.createElement('STYLE') as FakeElement).attrs.nonce).toBe('abc');
    });

    it('não mexe nos outros elementos', () => {
        expect((run('abc').createElement('div') as FakeElement).attrs.nonce).toBeUndefined();
    });

    it('trata o nonce como dado, sem injetar código', () => {
        const doc = run("x');alert(1);('");
        expect((doc.createElement('style') as FakeElement).attrs.nonce).toBe("x');alert(1);('");
    });
});

const directives = (csp: string) =>
    Object.fromEntries(csp.split('; ').map(part => [part.split(' ')[0], part]));

describe('buildCsp', () => {
    it('amarra scripts ao nonce e bloqueia frames, base e objetos', () => {
        const d = directives(buildCsp({ nonce: 'abc', isDev: false }));
        expect(d['script-src']).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
        expect(d['frame-ancestors']).toBe("frame-ancestors 'none'");
        expect(d['base-uri']).toBe("base-uri 'none'");
        expect(d['object-src']).toBe("object-src 'none'");
        expect(d['form-action']).toBe("form-action 'self'");
        expect(d['default-src']).toBe("default-src 'self'");
    });

    it('libera conexões externas só para a BrasilAPI fora da página da Meta', () => {
        const d = directives(buildCsp({ nonce: 'abc', isDev: false }));
        expect(d['connect-src']).toBe("connect-src 'self' https://brasilapi.com.br");
        expect(d['frame-src']).toBe("frame-src 'self'");
    });

    it('na página da Meta libera o SDK, as conexões e os frames do Facebook', () => {
        const d = directives(buildCsp({ nonce: 'abc', isDev: false, meta: true }));
        expect(d['connect-src']).toBe(
            "connect-src 'self' https://brasilapi.com.br https://www.facebook.com https://connect.facebook.net https://graph.facebook.com",
        );
        expect(d['frame-src']).toBe(
            "frame-src 'self' https://www.facebook.com https://web.facebook.com https://business.facebook.com",
        );
    });

    it('em produção os estilos exigem o nonce e não aceitam inline', () => {
        const style = directives(buildCsp({ nonce: 'abc', isDev: false }))['style-src'];
        expect(style).toBe("style-src 'self' 'nonce-abc'");
    });

    it('em desenvolvimento aceita estilos inline, sem nonce (o nonce faria o navegador ignorar o inline)', () => {
        const style = directives(buildCsp({ nonce: 'abc', isDev: true }))['style-src'];
        expect(style).toBe("style-src 'self' 'unsafe-inline'");
    });

    it('em produção só a página da Meta aceita unsafe-eval e o SDK', () => {
        const meta = directives(buildCsp({ nonce: 'abc', isDev: false, meta: true }))['script-src'];
        expect(meta).toBe(
            "script-src 'self' 'nonce-abc' 'strict-dynamic' 'unsafe-eval' https://connect.facebook.net",
        );
        const other = buildCsp({ nonce: 'abc', isDev: false });
        expect(other).not.toContain('unsafe-eval');
        expect(other).not.toContain('facebook.net');
        expect(directives(other)['script-src']).not.toContain('unsafe-inline');
    });

    it('em desenvolvimento aceita unsafe-eval para o recarregamento de módulos', () => {
        expect(buildCsp({ nonce: 'abc', isDev: true })).toContain("'unsafe-eval'");
    });
});

describe('buildSecurityHeaders', () => {
    it('inclui os cabeçalhos de endurecimento', () => {
        const headers = buildSecurityHeaders({ pathname: '/home', nonce: 'n', isDev: false });
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
        expect(headers['X-Frame-Options']).toBe('DENY');
        expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
        expect(headers['Strict-Transport-Security']).toContain('max-age=');
        expect(headers['Content-Security-Policy']).toContain("'nonce-n'");
    });

    it('aplica a política da Meta só em /meu-perfil', () => {
        const csp = (pathname: string) =>
            buildSecurityHeaders({ pathname, nonce: 'n', isDev: false })['Content-Security-Policy'];
        expect(csp('/meu-perfil')).toContain('connect.facebook.net');
        expect(csp('/home')).not.toContain('facebook');
    });

    it('não envia referrer na página de callback do SSO', () => {
        const headers = buildSecurityHeaders({
            pathname: '/sso-callback',
            nonce: 'n',
            isDev: false,
        });
        expect(headers['Referrer-Policy']).toBe('no-referrer');
    });
});
