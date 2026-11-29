type CspInput = { nonce: string; isDev: boolean; meta?: boolean };
type HeadersInput = CspInput & { pathname: string };

const META_SIGNUP_PATH = '/meu-perfil';
const META_SCRIPT = 'https://connect.facebook.net';
const META_CONNECT = [
    'https://www.facebook.com',
    'https://connect.facebook.net',
    'https://graph.facebook.com',
];
const META_FRAMES = [
    'https://www.facebook.com',
    'https://web.facebook.com',
    'https://business.facebook.com',
];

/** Monta a Content-Security-Policy com o nonce da requisição; o SDK da Meta só entra com `meta`. */
export function buildCsp({ nonce, isDev, meta = false }: CspInput): string {
    const script = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
    if (isDev || meta) script.push("'unsafe-eval'");
    if (meta) script.push(META_SCRIPT);
    const style = isDev ? ["'self'", "'unsafe-inline'"] : ["'self'", `'nonce-${nonce}'`];
    const connect = ["'self'", 'https://brasilapi.com.br', ...(meta ? META_CONNECT : [])];
    if (isDev) connect.push('ws:', 'wss:');

    return [
        "default-src 'self'",
        `script-src ${script.join(' ')}`,
        `style-src ${style.join(' ')}`,
        "style-src-attr 'unsafe-inline'",
        "img-src 'self' data: blob: https://res.cloudinary.com",
        "font-src 'self'",
        `connect-src ${connect.join(' ')}`,
        `frame-src ${["'self'", ...(meta ? META_FRAMES : [])].join(' ')}`,
        "frame-ancestors 'none'",
        "form-action 'self'",
        "base-uri 'none'",
        "object-src 'none'",
    ].join('; ');
}

/**
 * Faz toda `<style>` criada depois desta chamada receber o nonce. Não depende de nada fora do
 * próprio corpo, para poder ser enviada como texto no script do layout.
 */
export function patchStyleNonce(nonce: string, documentClass: typeof Document): void {
    const create = documentClass.prototype.createElement;
    documentClass.prototype.createElement = function (
        this: Document,
        tag: string,
        options?: ElementCreationOptions,
    ) {
        const element = create.call(this, tag, options);
        if (String(tag).toLowerCase() === 'style') element.setAttribute('nonce', nonce);
        return element;
    } as typeof create;
}

/** Script que põe o nonce da requisição em toda `<style>` criada em tempo de execução. */
export function styleNonceScript(nonce: string): string {
    return `(${patchStyleNonce.toString()})(${JSON.stringify(nonce)},Document);`;
}

/** Cabeçalhos de segurança aplicados a toda resposta de página. */
export function buildSecurityHeaders({
    pathname,
    nonce,
    isDev,
}: HeadersInput): Record<string, string> {
    return {
        'Content-Security-Policy': buildCsp({ nonce, isDev, meta: pathname === META_SIGNUP_PATH }),
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
        'Cross-Origin-Opener-Policy':
            pathname === META_SIGNUP_PATH ? 'same-origin-allow-popups' : 'same-origin',
    };
}
