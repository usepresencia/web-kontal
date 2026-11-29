import { appUrl, authClientId, requiredEnv } from '@/lib/config/app-env';
import { authIssuer } from '@/lib/config/env';
import { createWebAuth, redisStore, type WebAuth } from '@usepresencia/auth/web';
import { Redis } from 'ioredis';
import 'server-only';

let instance: WebAuth | undefined;

function create(): WebAuth {
    const base = appUrl();
    const redis = new Redis(requiredEnv('REDIS_URL'), {
        maxRetriesPerRequest: 1,
        commandTimeout: 3000,
    });
    redis.on('error', error => console.error(`Redis indisponível: ${error.name}`));

    return createWebAuth({
        issuer: authIssuer(),
        clientId: authClientId(),
        clientSecret: requiredEnv('AUTH_CLIENT_SECRET'),
        redirectUri: `${base}/api/auth/callback`,
        postLogoutRedirectUri: base,
        resource: 'urn:presencia:api-kontal',
        scope: 'api',
        store: redisStore(redis, {
            prefix: 'web-kontal:',
            encryptionKey: requiredEnv('SESSION_KEY'),
        }),
    });
}

/** Login e sessão do Kontal; a mesma instância em todo o processo. */
export function webAuth(): WebAuth {
    instance ??= create();
    return instance;
}
