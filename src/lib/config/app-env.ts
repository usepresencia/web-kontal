/** Lê uma variável obrigatória; a mensagem de erro cita o nome, nunca o valor. */
export function requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`${name} não configurada.`);
    return value;
}

export const withoutSlash = (url: string) => url.replace(/\/$/, '');

/** Endereço público do Kontal. */
export const appUrl = (): string => withoutSlash(requiredEnv('APP_URL'));

/** Indica se o endereço público usa HTTPS, o que define o prefixo `__Host-` dos cookies. */
export const isSecureApp = (): boolean => appUrl().startsWith('https://');

export const authClientId = (): string => requiredEnv('AUTH_CLIENT_ID');
