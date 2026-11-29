import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const writeTenantId = vi.fn();
const clearTenantId = vi.fn();
const takeReturnPath = vi.fn();
vi.mock('@/lib/auth/session-cookies', () => ({ writeTenantId, clearTenantId, takeReturnPath }));

const apiFetch = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch }));

const logout = vi.fn();
vi.mock('@/lib/auth/web-auth', () => ({ webAuth: () => ({ logout }) }));
const readSessionId = vi.fn();
vi.mock('@/lib/auth/current-session', () => ({ readSessionId }));
const setCookie = vi.fn();
vi.mock('next/headers', () => ({ cookies: async () => ({ set: setCookie }) }));

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));

const { selectCompanyAction, switchCompanyAction, logoutAction } = await import('./session');

beforeEach(() => {
    vi.clearAllMocks();
});

describe('selectCompanyAction', () => {
    const tenants = [
        { companyId: 'c1', name: 'A', role: 'OWNER', isActive: true },
        { companyId: 'c2', name: 'B', role: 'OWNER', isActive: false },
    ];

    it('grava a empresa e vai para a home quando ela está na lista', async () => {
        apiFetch.mockResolvedValue(tenants);
        await expect(selectCompanyAction('c1')).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('c1');
    });

    it('segue para a página pedida antes do login', async () => {
        apiFetch.mockResolvedValue(tenants);
        takeReturnPath.mockResolvedValue('/operacoes/pagar?x=1');
        await expect(selectCompanyAction('c1')).rejects.toThrow('REDIRECT:/operacoes/pagar?x=1');
    });

    it('ignora destino guardado que sai do app', async () => {
        apiFetch.mockResolvedValue(tenants);
        takeReturnPath.mockResolvedValue('//evil.test');
        await expect(selectCompanyAction('c1')).rejects.toThrow('REDIRECT:/home');
    });

    it('recusa empresa que o usuário não acessa', async () => {
        apiFetch.mockResolvedValue(tenants);
        expect(await selectCompanyAction('outra')).toEqual({ ok: false });
        expect(writeTenantId).not.toHaveBeenCalled();
    });

    it('recusa empresa inativa', async () => {
        apiFetch.mockResolvedValue(tenants);
        expect(await selectCompanyAction('c2')).toEqual({ ok: false });
        expect(writeTenantId).not.toHaveBeenCalled();
    });

    it('recusa identificador malformado sem consultar a API', async () => {
        expect(await selectCompanyAction('')).toEqual({ ok: false });
        expect(await selectCompanyAction('x'.repeat(200))).toEqual({ ok: false });
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

describe('switchCompanyAction', () => {
    const tenants = [
        { companyId: 'c1', name: 'A', role: 'OWNER', isActive: true },
        { companyId: 'c2', name: 'B', role: 'OWNER', isActive: false },
    ];

    it('grava a empresa sem redirecionar, para a tela atual recarregar', async () => {
        apiFetch.mockResolvedValue(tenants);
        expect(await switchCompanyAction('c1')).toEqual({ ok: true });
        expect(writeTenantId).toHaveBeenCalledWith('c1');
    });

    it('recusa empresa fora da lista, inativa ou malformada', async () => {
        apiFetch.mockResolvedValue(tenants);
        expect(await switchCompanyAction('outra')).toEqual({ ok: false });
        expect(await switchCompanyAction('c2')).toEqual({ ok: false });
        expect(await switchCompanyAction('')).toEqual({ ok: false });
        expect(writeTenantId).not.toHaveBeenCalled();
    });
});

describe('logoutAction', () => {
    const cookie = { name: 'web-kontal-session', value: '', options: { maxAge: 0 } };
    const url = 'https://auth.test/session/end?client_id=web-kontal';

    it('encerra a sessão, limpa os cookies e leva ao logout do auth', async () => {
        readSessionId.mockResolvedValue('sessao');
        logout.mockResolvedValue({ url, cookie });
        await expect(logoutAction()).rejects.toThrow(`REDIRECT:${url}`);
        expect(logout).toHaveBeenCalledWith('sessao');
        expect(setCookie).toHaveBeenCalledWith(cookie.name, '', cookie.options);
        expect(clearTenantId).toHaveBeenCalled();
    });

    it('também sai quando não há cookie de sessão', async () => {
        readSessionId.mockResolvedValue(undefined);
        logout.mockResolvedValue({ url, cookie });
        await expect(logoutAction()).rejects.toThrow(`REDIRECT:${url}`);
    });

    it('mantém os cookies quando a sessão não pode ser apagada', async () => {
        logout.mockRejectedValue(new Error('AUTH_UNAVAILABLE'));
        await expect(logoutAction()).rejects.toThrow(
            'REDIRECT:/erro-de-acesso?motivo=indisponivel',
        );
        expect(setCookie).not.toHaveBeenCalled();
        expect(clearTenantId).not.toHaveBeenCalled();
    });
});
