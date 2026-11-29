import { appUrl, authClientId } from '@/lib/config/env';

/** Nome do cookie de sessão que o pacote do auth grava, para quem só confere a presença dele. */
export function sessionCookieName(): string {
    const prefix = appUrl().startsWith('https://') ? '__Host-' : '';
    return `${prefix}${authClientId()}-session`;
}
