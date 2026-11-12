// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersPanel } from './users-panel';
const { push, invite, templateStatus } = vi.hoisted(() => ({
    push: vi.fn(),
    invite: vi.fn(),
    templateStatus: vi.fn(),
}));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push }),
    usePathname: () => '/meu-perfil',
}));
vi.mock('@/lib/_hooks/use-pagination-query', () => ({
    usePaginationQuery: () => ({ onPageChange: vi.fn(), onPageSizeChange: vi.fn() }),
}));
vi.mock('@/lib/_components/busy-provider', () => ({ useBusyFlag: vi.fn() }));
vi.mock('@/lib/_utils/notify', () => ({ notifyResult: vi.fn(), notify: vi.fn() }));
vi.mock('@/actions/invitations', () => ({
    inviteUserAction: invite,
    loadInvitationTemplateStatusAction: templateStatus,
    resendInvitationAction: vi.fn(),
    revokeInvitationAction: vi.fn(),
}));
const currentUser = { id: 'u1', name: 'Ana', email: 'ana@example.com' };
const users = [
    {
        id: 'm1',
        userId: 'u1',
        name: 'Ana',
        email: 'ana@example.com',
        role: 'OWNER',
        status: 'ACTIVE' as const,
        deliveryStatus: null,
    },
    {
        id: 'i1',
        userId: null,
        name: 'João',
        email: 'joao@example.com',
        role: 'ACCOUNTANT',
        status: 'PENDING' as const,
        deliveryStatus: 'FAILED' as const,
    },
];
beforeEach(() => {
    vi.clearAllMocks();
    templateStatus.mockResolvedValue({
        ok: true,
        data: { state: 'READY', provider: 'META', templateName: 'convite_usuario', canSend: true },
    });
});
afterEach(cleanup);

const openInvite = () => {
    render(
        <UsersPanel
            currentUser={currentUser}
            page={{ items: users, page: 1, pageSize: 10, total: 2 }}
            canManage
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Convidar usuário' }));
};
const channels = () => screen.getByRole('button', { name: 'Enviar convite por' });
describe('UsersPanel integrado', () => {
    it('limpa o erro ao fechar e reabrir o convite', async () => {
        invite.mockResolvedValue({ ok: false, message: 'Convite indisponível' });
        render(
            <UsersPanel
                currentUser={currentUser}
                page={{ items: users, page: 1, pageSize: 10, total: 2 }}
                canManage
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Convidar usuário' }));
        fireEvent.change(screen.getByLabelText('E-mail'), {
            target: { value: 'novo@example.com' },
        });
        fireEvent.submit(screen.getByRole('button', { name: 'Enviar convite' }).closest('form')!);
        await screen.findByText('Convite indisponível');
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Cancelar' }).hasAttribute('disabled')).toBe(
                false,
            ),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        fireEvent.click(screen.getByRole('button', { name: 'Convidar usuário' }));
        expect(screen.queryByText('Convite indisponível')).toBeNull();
    });

    it('mostra membros e convites e envia a busca para o servidor', () => {
        render(
            <UsersPanel
                currentUser={currentUser}
                page={{ items: users, page: 1, pageSize: 10, total: 2 }}
                canManage
            />,
        );
        expect(screen.getByText('João')).toBeDefined();
        expect(screen.getByText('Falha no envio')).toBeDefined();
        expect(screen.getAllByText('(você)')).toHaveLength(1);
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'joao' } });
        fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
        expect(push).toHaveBeenCalledWith('/meu-perfil?secao=usuarios&pageSize=10&search=joao');
        expect(screen.getByText('joao@example.com')).toBeDefined();
    });
    it('não oferece ações de gestão para quem não é proprietário', () => {
        render(
            <UsersPanel
                currentUser={currentUser}
                page={{ items: users, page: 1, pageSize: 10, total: 2 }}
                canManage={false}
            />,
        );
        expect(screen.queryByRole('button', { name: 'Convidar usuário' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Reenviar' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Cancelar convite' })).toBeNull();
    });

    it('seleciona vários métodos de envio em um dropdown com caixas de seleção', () => {
        openInvite();
        expect(channels().textContent).toContain('E-mail');
        fireEvent.click(channels());
        const whatsapp = screen.getByRole('checkbox', { name: 'WhatsApp' });
        expect(screen.getByRole('checkbox', { name: 'E-mail' }).getAttribute('aria-checked')).toBe(
            'true',
        );
        fireEvent.click(whatsapp);
        expect(whatsapp.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByRole('listbox', { name: 'Enviar convite por' })).toBeDefined();
        expect(channels().textContent).toContain('E-mail, WhatsApp');
        const sent = Array.from(
            document.querySelectorAll<HTMLInputElement>('input[name="deliveryChannels"]'),
        ).map(input => input.value);
        expect(sent).toEqual(['EMAIL', 'WHATSAPP']);
        fireEvent.click(screen.getByRole('checkbox', { name: 'E-mail' }));
        expect(channels().textContent).toContain('WhatsApp');
        expect(channels().textContent).not.toContain('E-mail');
    });

    it('valida e mostra o template de convite quando o WhatsApp é escolhido', async () => {
        templateStatus.mockResolvedValue({
            ok: true,
            data: {
                state: 'READY',
                provider: 'META',
                templateName: 'convite_usuario',
                canSend: true,
            },
        });
        openInvite();
        expect(templateStatus).not.toHaveBeenCalled();
        fireEvent.click(channels());
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        expect(await screen.findByText('convite_usuario')).toBeDefined();
        expect(screen.getByText(/Template de convite:/)).toBeDefined();
        expect(
            (screen.getByRole('button', { name: 'Enviar convite' }) as HTMLButtonElement).disabled,
        ).toBe(false);
    });

    it('bloqueia o envio quando não há template válido para o WhatsApp', async () => {
        templateStatus.mockResolvedValue({
            ok: true,
            data: { state: 'NO_TEMPLATE', provider: 'META', canSend: false },
        });
        openInvite();
        fireEvent.click(channels());
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Escolha o template');
        expect(
            (screen.getByRole('button', { name: 'Enviar convite' }) as HTMLButtonElement).disabled,
        ).toBe(true);
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        await waitFor(() =>
            expect(
                (screen.getByRole('button', { name: 'Enviar convite' }) as HTMLButtonElement)
                    .disabled,
            ).toBe(false),
        );
    });

    it('permite enviar sem template quando a conexão aceita o texto padrão', async () => {
        templateStatus.mockResolvedValue({
            ok: true,
            data: { state: 'NO_TEMPLATE', provider: 'EVOLUTION', canSend: true },
        });
        openInvite();
        fireEvent.click(channels());
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        expect(await screen.findByText(/mensagem de texto padrão/)).toBeDefined();
        expect(
            (screen.getByRole('button', { name: 'Enviar convite' }) as HTMLButtonElement).disabled,
        ).toBe(false);
    });

    it('não permite enviar sem nenhum método escolhido', () => {
        openInvite();
        fireEvent.click(channels());
        fireEvent.click(screen.getByRole('checkbox', { name: 'E-mail' }));
        expect(
            (screen.getByRole('button', { name: 'Enviar convite' }) as HTMLButtonElement).disabled,
        ).toBe(true);
    });

    it('pede o WhatsApp do convidado com máscara apenas quando o WhatsApp é escolhido', () => {
        openInvite();
        expect(screen.queryByLabelText('WhatsApp do convidado')).toBeNull();
        fireEvent.click(channels());
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        const phone = screen.getByLabelText('WhatsApp do convidado') as HTMLInputElement;
        expect(phone.required).toBe(true);
        fireEvent.change(phone, { target: { value: '11987654321' } });
        expect(phone.value).toBe('(11) 98765-4321');
        fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }));
        expect(screen.queryByLabelText('WhatsApp do convidado')).toBeNull();
    });
});
