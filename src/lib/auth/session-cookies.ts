import { cookies } from 'next/headers';
import 'server-only';
import {
    cookieNames,
    SESSION_MAX_AGE_SECONDS,
    sessionCookieOptions,
    TOKEN_MAX_AGE_SECONDS,
} from './cookie-options';

const isProduction = () => process.env.NODE_ENV === 'production';

/** Empresa ativa da sessão, lida do cookie httpOnly. */
export async function readTenantId(): Promise<string | null> {
    const store = await cookies();
    return store.get(cookieNames(isProduction()).tenant)?.value ?? null;
}

/** Grava o token da sessão em cookie httpOnly. */
export async function writeToken(token: string): Promise<void> {
    const store = await cookies();
    store.set(
        cookieNames(isProduction()).token,
        token,
        sessionCookieOptions(TOKEN_MAX_AGE_SECONDS, isProduction()),
    );
}

/** Grava a empresa ativa em cookie httpOnly, com a mesma validade da sessão. */
export async function writeTenantId(companyId: string): Promise<void> {
    const store = await cookies();
    store.set(
        cookieNames(isProduction()).tenant,
        companyId,
        sessionCookieOptions(SESSION_MAX_AGE_SECONDS, isProduction()),
    );
}

const RETURN_MAX_AGE_SECONDS = 10 * 60;

/** Guarda para onde voltar depois do login (ex.: o convite), por dez minutos. */
export async function writeReturnPath(path: string): Promise<void> {
    const store = await cookies();
    store.set(
        cookieNames(isProduction()).returnTo,
        path,
        sessionCookieOptions(RETURN_MAX_AGE_SECONDS, isProduction()),
    );
}

/** Lê e apaga o caminho de volta guardado antes do login. */
export async function takeReturnPath(): Promise<string | null> {
    const store = await cookies();
    const name = cookieNames(isProduction()).returnTo;
    const path = store.get(name)?.value ?? null;
    if (path) store.set(name, '', sessionCookieOptions(0, isProduction()));
    return path;
}

/** Apaga os cookies de sessão. */
export async function clearSession(): Promise<void> {
    const store = await cookies();
    const names = cookieNames(isProduction());
    store.delete(names.token);
    store.delete(names.tenant);
}

/** Apaga só a empresa ativa. */
export async function clearTenantId(): Promise<void> {
    const store = await cookies();
    store.set(cookieNames(isProduction()).tenant, '', sessionCookieOptions(0, isProduction()));
}
