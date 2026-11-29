import { ApiError } from '@/lib/api/errors';
import { WebAuthError } from '@usepresencia/auth/web';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import 'server-only';
import { REQUEST_PATH_HEADER, sessionEndedPath } from './paths';
import { webAuth } from './web-auth';

const UNAVAILABLE = 'O login está indisponível no momento. Tente novamente.';

/** Identificador da sessão do navegador, lido do cookie. */
export async function readSessionId(): Promise<string | undefined> {
    const store = await cookies();
    return store.get(webAuth().sessionCookieName)?.value;
}

/** Página que reinicia o login, levando o caminho em que a pessoa estava. */
export async function sessionEndedFromHere(motivo?: 'recusada'): Promise<string> {
    const path = (await headers()).get(REQUEST_PATH_HEADER) ?? undefined;
    return sessionEndedPath(path, motivo);
}

/**
 * Entrega um access token válido da sessão. Sem sessão, redireciona para a página que reinicia o
 * login.
 *
 * @throws ApiError 503 se o auth ou o armazenamento da sessão estiverem indisponíveis.
 */
export async function accessToken(): Promise<string> {
    const sessionId = await readSessionId();
    try {
        return await webAuth().getAccessToken(sessionId);
    } catch (error) {
        if (!(error instanceof WebAuthError && error.code === 'SESSION_ENDED')) {
            throw new ApiError(503, 'AUTH_UNAVAILABLE', UNAVAILABLE);
        }
    }
    redirect(await sessionEndedFromHere());
}

/** Indica se há sessão; indisponibilidade conta como sem sessão. */
export async function isSignedIn(): Promise<boolean> {
    try {
        return (await webAuth().getSession(await readSessionId())) !== null;
    } catch {
        return false;
    }
}
