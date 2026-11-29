import {
    cookieNames,
    RETURN_MAX_AGE_SECONDS,
    sessionCookieOptions,
} from '@/lib/auth/cookie-options';
import { ACCESS_DENIED_PATH, accessErrorPath } from '@/lib/auth/paths';
import { webAuth } from '@/lib/auth/web-auth';
import { appUrl } from '@/lib/config/env';
import { WebAuthError } from '@usepresencia/auth/web';
import { NextResponse, type NextRequest } from 'next/server';

const PAGES_WITHOUT_COMPANY = /^\/($|\?|(empresa|convites)($|[/?]))/;

function failurePath(error: unknown): string {
    const code = error instanceof WebAuthError ? error.code : undefined;
    if (code === 'LOGIN_INVALID') return accessErrorPath('login');
    if (code === 'ACCESS_DENIED') return ACCESS_DENIED_PATH;
    console.error(`Falha ao concluir o login: ${(error as Error).name}`);
    return accessErrorPath('indisponivel');
}

/** Conclui o login, abre a sessão e esquece a empresa escolhida na anterior. */
export async function GET(request: NextRequest) {
    const isProduction = process.env.NODE_ENV === 'production';
    try {
        const { cookies, returnTo } = await webAuth().finishLogin({
            callbackUrl: `${appUrl()}/api/auth/callback${request.nextUrl.search}`,
            cookies: Object.fromEntries(
                request.cookies.getAll().map(({ name, value }) => [name, value]),
            ),
        });
        const response = NextResponse.redirect(new URL(returnTo ?? '/', appUrl()));
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        response.cookies.set(
            cookieNames(isProduction).tenant,
            '',
            sessionCookieOptions(0, isProduction),
        );
        if (returnTo && !PAGES_WITHOUT_COMPANY.test(returnTo)) {
            response.cookies.set(
                cookieNames(isProduction).returnTo,
                returnTo,
                sessionCookieOptions(RETURN_MAX_AGE_SECONDS, isProduction),
            );
        }
        return response;
    } catch (error) {
        return NextResponse.redirect(appUrl() + failurePath(error));
    }
}
