import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const connections: unknown[][] = [];
vi.mock('ioredis', () => ({
    Redis: class {
        constructor(...args: unknown[]) {
            connections.push(args);
        }
        on() {
            return this;
        }
    },
}));

const ENVIRONMENT = {
    AUTH_ISSUER: 'https://auth.web.presencia.com.br',
    AUTH_CLIENT_ID: 'web-kontal',
    AUTH_CLIENT_SECRET: 's'.repeat(43),
    APP_URL: 'https://kontal.web.presencia.com.br',
    REDIS_URL: 'redis://localhost:6379',
    SESSION_KEY: Buffer.alloc(32, 1).toString('base64'),
};

const load = async (changes: Partial<Record<keyof typeof ENVIRONMENT, string>> = {}) => {
    vi.resetModules();
    Object.entries({ ...ENVIRONMENT, ...changes }).forEach(([name, value]) =>
        vi.stubEnv(name, value),
    );
    return {
        ...(await import('./web-auth')),
        ...(await import('./session-cookie-name')),
    };
};

beforeEach(() => {
    vi.unstubAllEnvs();
    connections.length = 0;
});

describe('instância do login', () => {
    it('é criada uma única vez, no primeiro uso', async () => {
        const { webAuth } = await load();
        expect(connections).toHaveLength(0);
        expect(webAuth()).toBe(webAuth());
        expect(connections).toEqual([
            ['redis://localhost:6379', { maxRetriesPerRequest: 1, commandTimeout: 3000 }],
        ]);
    });

    it.each(Object.keys(ENVIRONMENT) as (keyof typeof ENVIRONMENT)[])(
        'recusa a falta de %s sem expor valores',
        async name => {
            const { webAuth } = await load({ [name]: '' });
            expect(() => webAuth()).toThrow(name);
            try {
                webAuth();
            } catch (error) {
                expect(String(error)).not.toContain(ENVIRONMENT.AUTH_CLIENT_SECRET);
                expect(String(error)).not.toContain(ENVIRONMENT.SESSION_KEY);
            }
        },
    );

    it('pode ser importada sem ambiente', async () => {
        vi.resetModules();
        await expect(import('./web-auth')).resolves.toBeTruthy();
    });

    it.each([
        ['https://kontal.web.presencia.com.br', '__Host-web-kontal-session'],
        ['http://localhost:3002', 'web-kontal-session'],
    ])('usa o mesmo nome de cookie do pacote em %s', async (APP_URL, expected) => {
        const { webAuth, sessionCookieName } = await load({ APP_URL });
        expect(sessionCookieName()).toBe(expected);
        expect(webAuth().sessionCookieName).toBe(expected);
    });
});
