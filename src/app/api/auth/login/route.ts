import { cookieNames, sessionCookieOptions } from '@/lib/auth/cookie-options';
import { accessErrorPath } from '@/lib/auth/paths';
import { webAuth } from '@/lib/auth/web-auth';
import { appUrl } from '@/lib/config/env';
import { NextResponse, type NextRequest } from 'next/server';

/** Inicia o login no auth; o retorno guardado em cookie vale mais que o da query. */
export async function GET(request: NextRequest) {
    const isProduction = process.env.NODE_ENV === 'production';
    const returnCookie = cookieNames(isProduction).returnTo;
    const returnTo =
        request.cookies.get(returnCookie)?.value ??
        request.nextUrl.searchParams.get('returnTo') ??
        undefined;

    try {
        const { url, cookie } = await webAuth().startLogin({ returnTo });
        const response = NextResponse.redirect(url);
        response.cookies.set(cookie.name, cookie.value, cookie.options);
        response.cookies.set(returnCookie, '', sessionCookieOptions(0, isProduction));
        return response;
    } catch (error) {
        console.error(`Falha ao iniciar o login: ${(error as Error).name}`);
        return NextResponse.redirect(appUrl() + accessErrorPath('indisponivel'));
    }
}
