import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const apiFetch = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch }));
const requireSession = vi.fn();
vi.mock('@/lib/auth/session', () => ({ requireSession }));
const readTenantId = vi.fn();
const writeTenantId = vi.fn();
const takeReturnPath = vi.fn();
vi.mock('@/lib/auth/session-cookies', () => ({ readTenantId, writeTenantId, takeReturnPath }));
vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));

const { GET } = await import('./route');

const tenant = (companyId: string, isActive = true) => ({
    companyId,
    name: companyId,
    role: 'OWNER',
    isActive,
});

const request = (empresa?: string) =>
    ({
        nextUrl: new URL(`http://app.test/api/tenant${empresa ? `?empresa=${empresa}` : ''}`),
    }) as never;

const answer = (tenants: unknown[], invitations: unknown[] = []) =>
    apiFetch.mockImplementation(async (path: string) =>
        path === '/auth/tenants' ? tenants : invitations,
    );

beforeEach(() => {
    vi.clearAllMocks();
    readTenantId.mockResolvedValue(null);
    takeReturnPath.mockResolvedValue(null);
});

describe('GET /api/tenant', () => {
    it('sem empresa no cookie abre a primeira ativa e vai para a home', async () => {
        answer([tenant('c0', false), tenant('c1'), tenant('c2')]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('c1');
    });

    it('mantém a empresa do cookie quando ela continua ativa', async () => {
        readTenantId.mockResolvedValue('c2');
        answer([tenant('c1'), tenant('c2')]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('c2');
    });

    it('troca a empresa do cookie que foi desativada pela primeira ativa', async () => {
        readTenantId.mockResolvedValue('c2');
        answer([tenant('c1'), tenant('c2', false)]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('c1');
    });

    it('abre a página pedida antes do login quando o caminho é interno', async () => {
        takeReturnPath.mockResolvedValue('/operacoes/pagar?x=1');
        answer([tenant('c1')]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/operacoes/pagar?x=1');
    });

    it('ignora caminho de retorno externo', async () => {
        takeReturnPath.mockResolvedValue('https://evil.test/x');
        answer([tenant('c1')]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/home');
    });

    it('sem empresa ativa e com convite pendente vai aos convites', async () => {
        answer([tenant('c1', false)], [{ id: 'i1' }]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/convites');
        expect(writeTenantId).not.toHaveBeenCalled();
    });

    it('sem empresa ativa e sem convite vai à página de empresa sem ambiente', async () => {
        answer([]);
        await expect(GET(request())).rejects.toThrow('REDIRECT:/sem-ambiente');
        expect(writeTenantId).not.toHaveBeenCalled();
    });

    it('abre a empresa informada na URL, acima da do cookie', async () => {
        readTenantId.mockResolvedValue('c1');
        answer([tenant('c1'), tenant('c2')]);
        await expect(GET(request('c2'))).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('c2');
    });

    it('empresa informada sem acesso ativo vai à página de empresa sem ambiente', async () => {
        answer([tenant('c1'), tenant('c2', false)]);
        await expect(GET(request('c2'))).rejects.toThrow('REDIRECT:/sem-ambiente');
        expect(writeTenantId).not.toHaveBeenCalled();
    });
});
