import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const logoutAction = vi.fn();
vi.mock('@/actions/session', () => ({ logoutAction }));
const apiFetch = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch }));
const writeReturnPath = vi.fn();
const writeTenantId = vi.fn();
vi.mock('@/lib/auth/session-cookies', () => ({ writeReturnPath, writeTenantId }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const { ApiError } = await import('@/lib/api/errors');
vi.mock('@/lib/config/env', () => ({
    kontalApiUrl: () => 'http://api.test',
    appUrl: () => 'https://kontal.test',
    authIssuer: () => 'https://auth.test',
}));
vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));
const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const {
    previewInvitationAction,
    createPasswordUrlAction,
    loginToAcceptAction,
    acceptFromLinkAction,
    switchAccountAction,
} = await import('./invitation-claim');

const TOKEN = 'a'.repeat(43);
const preview = {
    id: '11111111-1111-4111-8111-111111111111',
    companyName: 'Presencia Ltda',
    invitedEmail: 'na***@gmail.com',
    role: 'OPERATIONAL',
    account: 'NEW',
};
const reply = (status: number, body: unknown) => ({
    ok: status < 400,
    status,
    json: async () => body,
});
const back = `/api/auth/login?returnTo=%2Fconvites%2F${TOKEN}`;

beforeEach(() => vi.clearAllMocks());

describe('previewInvitationAction', () => {
    it('busca o convite pelo token, sem login', async () => {
        fetchMock.mockResolvedValue(reply(200, preview));
        expect(await previewInvitationAction(TOKEN)).toEqual({ ok: true, data: preview });
        expect(fetchMock).toHaveBeenCalledWith(`http://api.test/public/invitations/${TOKEN}`, {
            cache: 'no-store',
        });
    });
    it('token malformado ou convite que não vale mais vira indisponível', async () => {
        expect(await previewInvitationAction('<x>')).toEqual({ ok: false });
        fetchMock.mockResolvedValue(reply(410, { message: 'não vale' }));
        expect(await previewInvitationAction(TOKEN)).toEqual({ ok: false });
    });
});

describe('createPasswordUrlAction', () => {
    it('leva o código à tela de senha do auth, com a volta ao convite pelo login', async () => {
        fetchMock.mockResolvedValue(reply(200, { code: 'cod+/=&x' }));
        const result = await createPasswordUrlAction(TOKEN);
        expect(fetchMock).toHaveBeenCalledWith(
            `http://api.test/public/invitations/${TOKEN}/password-code`,
            { method: 'POST', cache: 'no-store' },
        );
        if (!result.ok) throw new Error(result.message);
        const url = new URL(result.url);
        expect(url.origin + url.pathname).toBe('https://auth.test/password/create');
        expect(url.search).toBe('');
        const fragment = new URLSearchParams(url.hash.slice(1));
        expect(fragment.get('code')).toBe('cod+/=&x');
        expect(fragment.get('returnTo')).toBe(`https://kontal.test${back}`);
    });
    it('repassa a recusa da API', async () => {
        fetchMock.mockResolvedValue(reply(409, { message: 'Entre pelo login.' }));
        expect(await createPasswordUrlAction(TOKEN)).toEqual({
            ok: false,
            message: 'Entre pelo login.',
        });
    });
    it.each([reply(200, {}), reply(500, null)])('resposta inesperada vira erro', async response => {
        fetchMock.mockResolvedValue(response);
        expect(await createPasswordUrlAction(TOKEN)).toEqual({
            ok: false,
            message: 'Não foi possível abrir o convite. Tente de novo.',
        });
    });
    it('token malformado não chama a API', async () => {
        expect((await createPasswordUrlAction('../x')).ok).toBe(false);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe('loginToAcceptAction', () => {
    it('devolve o login com a volta ao convite', async () => {
        expect(await loginToAcceptAction(TOKEN)).toEqual({ url: back });
        expect(await loginToAcceptAction('<x>')).toBeNull();
    });
});

describe('acceptFromLinkAction', () => {
    const ID = '11111111-1111-4111-8111-111111111111';
    it('aceita, grava a empresa e vai para a home', async () => {
        apiFetch.mockResolvedValue({ companyId: '22222222-2222-4222-8222-222222222222' });
        await expect(acceptFromLinkAction(ID)).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222');
    });
    it('e-mail de outra conta é diferente dos demais erros', async () => {
        apiFetch.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Entre com o e-mail convidado.'));
        expect(await acceptFromLinkAction(ID)).toEqual({ ok: false, otherAccount: true });
        apiFetch.mockRejectedValue(
            new ApiError(410, 'INVITATION_UNAVAILABLE', 'Este convite não vale mais.'),
        );
        expect(await acceptFromLinkAction(ID)).toEqual({
            ok: false,
            otherAccount: false,
            message: 'Este convite não vale mais.',
        });
    });
});

describe('switchAccountAction', () => {
    it('guarda a volta ao convite e sai', async () => {
        await switchAccountAction(TOKEN);
        expect(writeReturnPath).toHaveBeenCalledWith(`/convites/${TOKEN}`);
        expect(logoutAction).toHaveBeenCalled();
    });
    it('ignora token malformado', async () => {
        await switchAccountAction('<x>');
        expect(logoutAction).not.toHaveBeenCalled();
    });
});
