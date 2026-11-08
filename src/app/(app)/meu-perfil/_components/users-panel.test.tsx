// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UsersPanel } from './users-panel';
const { push, invite } = vi.hoisted(() => ({ push: vi.fn(), invite: vi.fn() }));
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
afterEach(cleanup);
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
});
