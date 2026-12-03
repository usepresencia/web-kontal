import { LINK_PREVIEW_PATH, loginPath, REQUEST_PATH_HEADER } from '@/lib/auth/paths';
import { sessionCookieName } from '@/lib/auth/session-cookie-name';
import { appUrl } from '@/lib/config/app-env';
import { buildSecurityHeaders } from '@/lib/security/csp';
import { isLinkPreviewBot } from '@/lib/security/link-preview-bot';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = [
    '/api/auth',
    '/sessao-expirada',
    '/erro-de-acesso',
    '/api/health',
    '/robots.txt',
    '/acesso-negado',
    '/descadastro',
    '/pagar',
    '/simulacao',
    '/design',
];

/** Páginas públicas só com algo depois do prefixo: o link do convite, mas não a lista. */
const PUBLIC_PREFIXES = ['/convites/'];

const isPublic = (pathname: string) =>
    PUBLIC_PATHS.some(path => pathname === path || pathname.startsWith(`${path}/`)) ||
    PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix) && pathname.length > prefix.length);

function loginUrl(returnTo: string): URL {
    const login = new URL(loginPath(returnTo), appUrl());
    login.hash = 'entrar';
    return login;
}

/**
 * Aplica CSP com nonce e cabeçalhos de segurança a toda página e faz a checagem otimista de
 * sessão (presença do cookie). Quem decide a autorização é a api-kontal, a cada chamada.
 */
export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const isProduction = process.env.NODE_ENV === 'production';
    const nonce = btoa(crypto.randomUUID());
    const securityHeaders = buildSecurityHeaders({ pathname, nonce, isDev: !isProduction });

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);
    requestHeaders.set(REQUEST_PATH_HEADER, pathname + request.nextUrl.search);
    requestHeaders.set('Content-Security-Policy', securityHeaders['Content-Security-Policy']);

    if (!isPublic(pathname) && !request.cookies.get(sessionCookieName())) {
        const response = isLinkPreviewBot(request.headers.get('user-agent'))
            ? NextResponse.rewrite(new URL(LINK_PREVIEW_PATH, request.url), {
                  request: { headers: requestHeaders },
              })
            : NextResponse.redirect(loginUrl(pathname + request.nextUrl.search));
        Object.entries(securityHeaders).forEach(([key, value]) => response.headers.set(key, value));
        return response;
    }

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    Object.entries(securityHeaders).forEach(([key, value]) => response.headers.set(key, value));
    return response;
}

export const config = {
    matcher: [
        {
            source: '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
            missing: [{ type: 'header', key: 'next-router-prefetch' }],
        },
    ],
};
