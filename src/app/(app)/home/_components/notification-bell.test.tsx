// @vitest-environment jsdom
import { BusyProvider } from '@/lib/_components/busy-provider';
import type { NotificationPage, UserNotification } from '@/lib/api/schemas/notification';
import type { Title } from '@/lib/api/schemas/title';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationBell } from './notification-bell';

const { getTitle, getEntries, markOne, push } = vi.hoisted(() => ({
    getTitle: vi.fn(),
    getEntries: vi.fn(),
    markOne: vi.fn(),
    push: vi.fn(),
}));
vi.mock('@/actions/titles', () => ({
    getTitleAction: getTitle,
    getTitleEntriesAction: getEntries,
    getTitlePaymentAccountsAction: vi.fn(),
    createEntryAction: vi.fn(),
}));
vi.mock('@/actions/notifications', () => ({
    loadNotificationPreviewAction: vi.fn(),
    markAllNotificationsReadAction: vi.fn(),
    markNotificationReadAction: markOne,
}));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push }),
    usePathname: () => '/home',
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/_hooks/use-pagination-query', () => ({
    usePaginationQuery: () => ({ onPageChange: vi.fn(), onPageSizeChange: vi.fn() }),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const TITLE_ID = '44444444-4444-4444-8444-444444444444';
const payable: UserNotification = {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Nova conta a pagar criada',
    description: 'Aluguel · R$ 4.800,00',
    type: 'PAYABLE_CREATED',
    createdAt: '2026-11-09T12:00:00.000Z',
    readAt: null,
    titleId: TITLE_ID,
};
const invite: UserNotification = {
    ...payable,
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Convite recebido',
    description: 'Acesse sua empresa',
    type: 'INVITATION_RECEIVED',
    titleId: null,
};
const title: Title = {
    id: TITLE_ID,
    presetId: 'p',
    presetName: 'Padrão',
    partyId: 'pt1',
    partyName: 'Imobiliária',
    seriesId: null,
    seriesIndex: null,
    type: 'EXPENSE',
    status: 'OPEN',
    description: 'Aluguel de novembro',
    amount: '4800.00',
    settledAmount: '0.00',
    remainingAmount: '4800.00',
    issueDate: '2026-11-01',
    expirationDate: '2026-11-10',
    feesPercentageMonthly: 0,
    createdAt: '2026-11-01T10:00:00.000Z',
};
const pageWith = (items: UserNotification[], unreadCount: number): NotificationPage => ({
    items,
    page: 1,
    pageSize: 5,
    total: items.length,
    unreadCount,
});
const bell = (page: NotificationPage) =>
    render(
        <BusyProvider>
            <NotificationBell notifications={page} />
        </BusyProvider>,
    );

beforeEach(() => {
    vi.clearAllMocks();
    getEntries.mockResolvedValue([]);
    markOne.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe('NotificationBell: contador', () => {
    it('mostra o número de não lidas na bolinha verde', () => {
        bell(pageWith([payable], 3));
        const button = screen.getByRole('button', { name: 'Notificações, 3 não lidas' });
        expect(button.textContent).toBe('3');
    });

    it('acima de 99 mostra 99+', () => {
        bell(pageWith([payable], 120));
        expect(screen.getByRole('button', { name: /120 não lidas/ }).textContent).toBe('99+');
    });

    it('sem não lidas não mostra bolinha nenhuma', () => {
        bell(pageWith([payable], 0));
        const button = screen.getByRole('button', { name: 'Notificações' });
        expect(button.textContent).toBe('');
    });
});

describe('NotificationBell: abrir uma notificação', () => {
    it('aviso de título abre o modal padrão de detalhes da transação, sem trocar de página', async () => {
        getTitle.mockResolvedValue(title);
        bell(pageWith([payable], 1));
        fireEvent.click(screen.getByRole('button', { name: /Notificações/ }));
        fireEvent.click(await screen.findByRole('button', { name: /Nova conta a pagar criada/ }));
        const dialog = await screen.findByRole('dialog', { name: /Detalhes da transação/ });
        expect(dialog.textContent).toContain('Aluguel de novembro');
        expect(getTitle).toHaveBeenCalledWith(TITLE_ID);
        expect(push).not.toHaveBeenCalled();
        await waitFor(() => expect(markOne).toHaveBeenCalledWith(payable.id));
    });

    it('aviso sem título abre o diálogo da notificação', async () => {
        bell(pageWith([invite], 1));
        fireEvent.click(screen.getByRole('button', { name: /Notificações/ }));
        fireEvent.click(await screen.findByRole('button', { name: /Convite recebido/ }));
        expect(
            await screen.findByRole('dialog', { name: 'Detalhes da notificação' }),
        ).toBeDefined();
        expect(getTitle).not.toHaveBeenCalled();
    });
});
