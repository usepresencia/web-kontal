import { authClientId, isSecureApp } from '@/lib/config/app-env';

/** Nome do cookie de sessão que o pacote do auth grava, para quem só confere a presença dele. */
export function sessionCookieName(): string {
    const prefix = isSecureApp() ? '__Host-' : '';
    return `${prefix}${authClientId()}-session`;
}
