import { ApiError } from '@/lib/api/errors';
import { WebAuthError } from '@usepresencia/auth/web';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import 'server-only';
import { SESSION_ENDED_PATH } from './paths';
import { webAuth } from './web-auth';

const UNAVAILABLE = 'O login está indisponível no momento. Tente novamente.';

/** Identificador da sessão do navegador, lido do cookie. */
export async function readSessionId(): Promise<string | undefined> {
    const store = await cookies();
    return store.get(webAuth().sessionCookieName)?.value;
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
        if (error instanceof WebAuthError && error.code === 'SESSION_ENDED') {
            redirect(SESSION_ENDED_PATH);
        }
        throw new ApiError(503, 'AUTH_UNAVAILABLE', UNAVAILABLE);
    }
}

/** Indica se há sessão; indisponibilidade conta como sem sessão. */
export async function isSignedIn(): Promise<boolean> {
    try {
        return (await webAuth().getSession(await readSessionId())) !== null;
    } catch {
        return false;
    }
}
