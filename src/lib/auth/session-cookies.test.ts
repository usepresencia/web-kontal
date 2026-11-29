import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const store = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
vi.mock('next/headers', () => ({ cookies: async () => store }));

const { clearTenantId, takeReturnPath } = await import('./session-cookies');

const expired = { httpOnly: true, sameSite: 'lax', path: '/', secure: true, maxAge: 0 };

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', 'https://kontal.test');
});

describe('cookies com prefixo __Host-', () => {
    it('apaga a empresa mantendo Secure, que o navegador exige', async () => {
        await clearTenantId();
        expect(store.set).toHaveBeenCalledWith('__Host-kontal-tenant', '', expired);
    });

    it('apaga o retorno depois de ler', async () => {
        store.get.mockReturnValue({ value: '/convites/abc' });
        await expect(takeReturnPath()).resolves.toBe('/convites/abc');
        expect(store.set).toHaveBeenCalledWith('__Host-kontal-return', '', expired);
    });
});

describe('sem HTTPS no endereço público', () => {
    it('usa o nome simples, sem Secure, mesmo no build de produção', async () => {
        vi.stubEnv('APP_URL', 'http://localhost:3002');
        vi.stubEnv('NODE_ENV', 'production');
        await clearTenantId();
        expect(store.set).toHaveBeenCalledWith('kontal-tenant', '', { ...expired, secure: false });
    });
});
