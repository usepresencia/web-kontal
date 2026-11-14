// @vitest-environment jsdom
import type { UserNotification } from '@/lib/api/schemas/notification';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationPanel, notificationTime } from './notification-panel';
const { markAll, markOne, push, notify, load } = vi.hoisted(() => ({
    markAll: vi.fn(),
    load: vi.fn(),
    markOne: vi.fn(),
    push: vi.fn(),
    notify: vi.fn(),
}));
vi.mock('@/actions/notifications', () => ({
    loadNotificationPreviewAction: load,
    markAllNotificationsReadAction: markAll,
    markNotificationReadAction: markOne,
}));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push }),
    usePathname: () => '/meu-perfil',
    useSearchParams: () => new URLSearchParams('secao=notificacoes'),
}));
vi.mock('@/lib/_hooks/use-pagination-query', () => ({
    usePaginationQuery: () => ({ onPageChange: vi.fn(), onPageSizeChange: vi.fn() }),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify }));
const notifications: UserNotification[] = [
    {
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Convite recebido',
        description: 'Acesse sua empresa',
        type: 'INVITATION_RECEIVED',
        createdAt: '2026-11-08T12:00:00Z',
        readAt: null,
        titleId: null,
    },
    {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Convite aceito',
        description: 'A pessoa aceitou',
        type: 'INVITATION_ACCEPTED',
        createdAt: '2026-11-07T12:00:00Z',
        readAt: '2026-11-08T12:00:00Z',
        titleId: null,
    },
];
const payable: UserNotification = {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Nova conta a pagar criada',
    description: 'Aluguel · R$ 4.800,00',
    type: 'PAYABLE_CREATED',
    createdAt: '2026-11-09T12:00:00Z',
    readAt: null,
    titleId: '44444444-4444-4444-8444-444444444444',
};
const page = { items: notifications, page: 1, pageSize: 10, total: 2, unreadCount: 1 };
beforeEach(() => {
    load.mockResolvedValue({ ...page, items: [notifications[0]], total: 1 });
    vi.clearAllMocks();
    markOne.mockResolvedValue({ ok: true });
    markAll.mockResolvedValue({ ok: true });
});
afterEach(cleanup);
describe('NotificationPanel', () => {
    it('consulta não lidas no servidor e mantém o link para a listagem completa', async () => {
        render(<NotificationPanel page={page} preview />);
        fireEvent.click(screen.getByRole('button', { name: 'Não lidas (1)' }));
        expect(screen.getByText('Convite recebido')).toBeDefined();
        await waitFor(() => expect(screen.queryByText('Convite aceito')).toBeNull());
        expect(load).toHaveBeenCalledWith(true);
        expect(
            screen.getByRole('link', { name: 'Ver todas as notificações' }).getAttribute('href'),
        ).toBe('/meu-perfil?secao=notificacoes');
        fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
        expect(screen.getByText('Convite aceito')).toBeDefined();
    });
    it('abre detalhes e marca como lida, sem navegar automaticamente', async () => {
        render(<NotificationPanel page={page} />);
        fireEvent.click(screen.getByRole('button', { name: /Convite recebido/ }));
        const dialog = await screen.findByRole('dialog', { name: 'Detalhes da notificação' });
        expect(dialog.textContent).toContain('Acesse sua empresa');
        expect(dialog.querySelector('a')).toBeNull();
        await waitFor(() => expect(markOne).toHaveBeenCalledWith(notifications[0].id));
        expect(push).not.toHaveBeenCalled();
    });
    it('aviso de título leva aos detalhes do título, marca como lida e não abre o diálogo', async () => {
        const onNavigate = vi.fn();
        const onSelect = vi.fn();
        render(
            <NotificationPanel
                page={{ ...page, items: [payable], total: 1, unreadCount: 1 }}
                onNavigate={onNavigate}
                onSelect={onSelect}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: /Nova conta a pagar criada/ }));
        expect(push).toHaveBeenCalledWith(
            '/operacoes/titulos/44444444-4444-4444-8444-444444444444',
        );
        expect(onNavigate).toHaveBeenCalled();
        expect(onSelect).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).toBeNull();
        await waitFor(() => expect(markOne).toHaveBeenCalledWith(payable.id));
    });
    it('delegação da prévia permite abrir detalhes fora do popover', async () => {
        const onSelect = vi.fn();
        render(<NotificationPanel page={page} preview onSelect={onSelect} />);
        fireEvent.click(screen.getByRole('button', { name: /Convite recebido/ }));
        await waitFor(() => expect(onSelect).toHaveBeenCalledWith(notifications[0]));
        expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('faz leitura em lote e atualiza o filtro com a resposta confirmada', async () => {
        let finish!: (value: { ok: boolean }) => void;
        markAll.mockImplementation(
            () =>
                new Promise(resolve => {
                    finish = resolve;
                }),
        );
        const { rerender } = render(<NotificationPanel page={page} />);
        fireEvent.click(screen.getByRole('button', { name: 'Marcar todas como lidas' }));
        await screen.findByRole('button', { name: 'Não lidas (0)' });
        rerender(
            <NotificationPanel
                page={{
                    ...page,
                    unreadCount: 0,
                    items: notifications.map(item => ({
                        ...item,
                        readAt: '2026-11-08T12:01:00Z',
                    })),
                }}
            />,
        );
        await act(async () => finish({ ok: true }));
        expect(markAll).toHaveBeenCalledOnce();
        expect(screen.getByRole('button', { name: 'Não lidas (0)' })).toBeDefined();
    });
    it('restaura não lidas quando o servidor recusa a leitura em lote', async () => {
        markAll.mockResolvedValueOnce({ ok: false, message: 'Falha no envio' });
        render(<NotificationPanel page={page} />);
        fireEvent.click(screen.getByRole('button', { name: 'Marcar todas como lidas' }));
        await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'Falha no envio'));
        expect(screen.getByRole('button', { name: 'Não lidas (1)' })).toBeDefined();
    });
    it('apresenta estado vazio e desabilita a leitura em lote', () => {
        render(
            <NotificationPanel page={{ ...page, items: [], total: 0, unreadCount: 0 }} preview />,
        );
        expect(screen.getByText('Nenhuma notificação por enquanto.')).toBeDefined();
        expect(
            (screen.getByRole('button', { name: 'Marcar todas como lidas' }) as HTMLButtonElement)
                .disabled,
        ).toBe(true);
    });
    it('formata datas relativas sem usar o relógio durante SSR', () => {
        const date = '2026-11-08T12:00:00Z';
        const time = Date.parse(date);
        expect(notificationTime(date, null)).toBe('08/11/2026');
        expect(notificationTime(date, time + 5 * 60000)).toBe('há 5 min');
        expect(notificationTime(date, time + 2 * 3600000)).toBe('há 2 h');
        expect(notificationTime(date, time + 86400000)).toBe('ontem');
    });
});
