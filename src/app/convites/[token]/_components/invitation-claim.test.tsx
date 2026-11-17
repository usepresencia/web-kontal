// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
    startInvitationSessionAction: vi.fn(),
    setPasswordAction: vi.fn(),
    loginToAcceptAction: vi.fn(),
    acceptInvitationAction: vi.fn(),
    logoutAction: vi.fn(),
}));
vi.mock('@/actions/invitation-claim', () => actions);
vi.mock('@/actions/invitations', () => ({
    acceptInvitationAction: actions.acceptInvitationAction,
}));
vi.mock('@/actions/session', () => ({ logoutAction: actions.logoutAction }));

const { InvitationClaim } = await import('./invitation-claim');

const TOKEN = 'a'.repeat(43);
const preview = {
    id: '11111111-1111-4111-8111-111111111111',
    companyName: 'Presencia Ltda',
    invitedEmail: 'na***@gmail.com',
    role: 'OPERATIONAL' as const,
    account: 'NEW' as const,
};

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it('primeiro acesso: aceitar abre a sessão e pede a senha antes de aceitar', async () => {
    actions.startInvitationSessionAction.mockResolvedValue({ ok: true });
    actions.setPasswordAction.mockResolvedValue({ ok: true });
    actions.acceptInvitationAction.mockResolvedValue({ ok: true });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn={false} />);
    expect(screen.getByText('Presencia Ltda')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    await screen.findByRole('dialog', { name: 'Defina sua senha' });
    expect(actions.startInvitationSessionAction).toHaveBeenCalledWith(TOKEN);
    expect(actions.acceptInvitationAction).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-segura' } });
    fireEvent.change(screen.getByLabelText('Confirme a senha'), { target: { value: 'outra' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar e entrar' }));
    expect(await screen.findByText('As senhas não conferem.')).toBeDefined();
    expect(actions.setPasswordAction).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirme a senha'), {
        target: { value: 'senha-segura' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar e entrar' }));
    await waitFor(() => expect(actions.acceptInvitationAction).toHaveBeenCalledWith(preview.id));
    expect(actions.setPasswordAction).toHaveBeenCalledWith('senha-segura');
});

it('quem já tem senha vai ao login e volta para o convite', async () => {
    render(
        <InvitationClaim
            token={TOKEN}
            preview={{ ...preview, account: 'PASSWORD' }}
            signedIn={false}
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    await waitFor(() => expect(actions.loginToAcceptAction).toHaveBeenCalledWith(TOKEN));
    expect(actions.startInvitationSessionAction).not.toHaveBeenCalled();
});

it('logado com outro e-mail: avisa para quem é o convite e oferece trocar de conta', async () => {
    actions.acceptInvitationAction.mockResolvedValue({
        ok: false,
        message: 'Entre com o e-mail convidado e verificado para aceitar este convite.',
    });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('Este convite é para na***@gmail.com.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Sair e entrar com outra conta' }));
    await waitFor(() => expect(actions.logoutAction).toHaveBeenCalled());
    expect(actions.startInvitationSessionAction).not.toHaveBeenCalled();
});
