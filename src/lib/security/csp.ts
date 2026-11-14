type CspInput = { nonce: string; isDev: boolean };
type HeadersInput = CspInput & { pathname: string };

const SSO_CALLBACK_PATH = '/sso-callback';

/** Monta a Content-Security-Policy com o nonce da requisição. */
export function buildCsp({ nonce, isDev }: CspInput): string {
    const script = [
        "'self'",
        `'nonce-${nonce}'`,
        "'strict-dynamic'",
        "'unsafe-eval'",
        'https://connect.facebook.net',
    ];
    // Em desenvolvimento aceita estilos inline sem nonce; em produção exige o nonce.
    const style = isDev ? ["'self'", "'unsafe-inline'"] : ["'self'", `'nonce-${nonce}'`];

    return [
        "default-src 'self'",
        `script-src ${script.join(' ')}`,
        `style-src ${style.join(' ')}`,
        // Libera atributos style, usados pelo Radix no posicionamento dos popovers.
        "style-src-attr 'unsafe-inline'",
        "img-src 'self' data: blob: https://res.cloudinary.com",
        "font-src 'self'",
        `connect-src 'self' https://brasilapi.com.br https://www.facebook.com https://connect.facebook.net https://graph.facebook.com${isDev ? ' ws: wss:' : ''}`,
        "frame-src 'self' https://www.facebook.com https://web.facebook.com https://business.facebook.com",
        "frame-ancestors 'none'",
        "form-action 'self'",
        "base-uri 'none'",
        "object-src 'none'",
    ].join('; ');
}

/**
 * Script que faz toda `<style>` criada em tempo de execução nascer com o nonce. Sonner e Radix
 * injetam CSS assim; sem o nonce a CSP de produção bloqueia (o toast some, o scroll-lock falha).
 */
export function styleNonceScript(nonce: string): string {
    return `(function(n){var c=Document.prototype.createElement;Document.prototype.createElement=function(t,o){var e=c.call(this,t,o);if(String(t).toLowerCase()==='style')e.setAttribute('nonce',n);return e};})(${JSON.stringify(nonce)});`;
}

/** Cabeçalhos de segurança aplicados a toda resposta de página. */
export function buildSecurityHeaders({
    pathname,
    nonce,
    isDev,
}: HeadersInput): Record<string, string> {
    return {
        'Content-Security-Policy': buildCsp({ nonce, isDev }),
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        // Mantém o token no fragmento da URL, que o navegador não envia no Referer.
        'Referrer-Policy':
            pathname === SSO_CALLBACK_PATH ? 'no-referrer' : 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
        'Cross-Origin-Opener-Policy':
            pathname === '/meu-perfil' ? 'same-origin-allow-popups' : 'same-origin',
    };
}
