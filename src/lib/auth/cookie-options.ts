/** Teto da sessão no auth: a empresa ativa vale o mesmo tempo. */
export const SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;

/** Prazo para voltar à página pedida antes do login. */
export const RETURN_MAX_AGE_SECONDS = 10 * 60;

/** Nomes dos cookies de sessão; em produção usam o prefixo __Host-, que exige Secure e path `/`. */
export function cookieNames(isProduction: boolean) {
    const prefix = isProduction ? '__Host-' : '';
    return {
        tenant: `${prefix}kontal-tenant`,
        returnTo: `${prefix}kontal-return`,
    };
}

/** Opções dos cookies de sessão: inacessíveis ao JavaScript e enviados só em navegação do mesmo site. */
export function sessionCookieOptions(maxAgeSeconds: number, isProduction: boolean) {
    return {
        httpOnly: true,
        sameSite: 'lax' as const,
        path: '/',
        secure: isProduction,
        maxAge: maxAgeSeconds,
    };
}
