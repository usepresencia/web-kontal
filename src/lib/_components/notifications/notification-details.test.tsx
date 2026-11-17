// @vitest-environment jsdom
import { BusyProvider } from '@/lib/_components/busy-provider';
import type { UserNotification } from '@/lib/api/schemas/notification';
import type { Title } from '@/lib/api/schemas/title';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationDetails } from './notification-details';

const { getTitle, getEntries, notify } = vi.hoisted(() => ({
    getTitle: vi.fn(),
    getEntries: vi.fn(),
    notify: vi.fn(),
}));
vi.mock('@/actions/titles', () => ({
    getTitleAction: getTitle,
    getTitleEntriesAction: getEntries,
    getTitlePaymentAccountsAction: vi.fn(),
    createEntryAction: vi.fn(),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify }));

const TITLE_ID = '44444444-4444-4444-8444-444444444444';
const plain: UserNotification = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Convite recebido',
    description: 'Acesse sua empresa',
    type: 'INVITATION_RECEIVED',
    createdAt: '2026-11-08T12:00:00.000Z',
    readAt: null,
    titleId: null,
};
const forTitle: UserNotification = {
    ...plain,
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Nova conta a pagar criada',
    description: 'Aluguel · R$ 4.800,00',
    type: 'PAYABLE_CREATED',
    titleId: TITLE_ID,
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

/** Pai com estado, como no sino: fechar o modal zera a notificação aberta. */
function Host({
    initial,
    onRestoreFocus,
    onClosed,
}: {
    initial: UserNotification | null;
    onRestoreFocus?: () => void;
    onClosed?: () => void;
}) {
    const [notification, setNotification] = useState(initial);
    return (
        <BusyProvider>
            <NotificationDetails
                notification={notification}
                onClose={() => {
                    setNotification(null);
                    onClosed?.();
                }}
                onRestoreFocus={onRestoreFocus}
            />
        </BusyProvider>
    );
}
const show = (notification: UserNotification | null, handlers = {}) =>
    render(<Host initial={notification} {...handlers} />);

beforeEach(() => {
    vi.clearAllMocks();
    getEntries.mockResolvedValue([]);
});
afterEach(cleanup);

describe('NotificationDetails', () => {
    it('aviso sem título abre o diálogo de detalhes da notificação, sem buscar nada', () => {
        show(plain);
        expect(screen.getByRole('dialog', { name: 'Detalhes da notificação' })).toBeDefined();
        expect(getTitle).not.toHaveBeenCalled();
    });

    it('aviso de título busca o título e abre o modal padrão de detalhes da transação', async () => {
        getTitle.mockResolvedValue(title);
        show(forTitle);
        const dialog = await screen.findByRole('dialog', { name: /Detalhes da transação/ });
        expect(getTitle).toHaveBeenCalledWith(TITLE_ID);
        expect(dialog.textContent).toContain('Aluguel de novembro');
        expect(screen.queryByRole('dialog', { name: 'Detalhes da notificação' })).toBeNull();
    });

    it('título que não existe mais avisa e fecha, sem abrir diálogo', async () => {
        getTitle.mockResolvedValue(null);
        const onClosed = vi.fn();
        show(forTitle, { onClosed });
        await waitFor(() => expect(onClosed).toHaveBeenCalled());
        expect(notify).toHaveBeenCalledWith('error', 'Não foi possível abrir o título.');
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('falha ao buscar o título também avisa e fecha', async () => {
        getTitle.mockRejectedValue(new Error('rede'));
        const onClosed = vi.fn();
        show(forTitle, { onClosed });
        await waitFor(() => expect(onClosed).toHaveBeenCalled());
        expect(notify).toHaveBeenCalledWith('error', 'Não foi possível abrir o título.');
    });

    it('ao fechar o modal do título, devolve o foco a quem abriu', async () => {
        getTitle.mockResolvedValue(title);
        const onRestoreFocus = vi.fn();
        show(forTitle, { onRestoreFocus });
        const dialog = await screen.findByRole('dialog', { name: /Detalhes da transação/ });
        fireEvent.keyDown(dialog, { key: 'Escape' });
        await waitFor(() => expect(onRestoreFocus).toHaveBeenCalled());
    });

    it('trocar de notificação enquanto carrega ignora a resposta antiga', async () => {
        let resolveFirst: (value: Title) => void = () => undefined;
        getTitle.mockImplementationOnce(
            () => new Promise<Title>(resolve => (resolveFirst = resolve)),
        );
        const { rerender } = render(
            <BusyProvider>
                <NotificationDetails notification={forTitle} onClose={vi.fn()} />
            </BusyProvider>,
        );
        rerender(
            <BusyProvider>
                <NotificationDetails notification={plain} onClose={vi.fn()} />
            </BusyProvider>,
        );
        resolveFirst(title);
        await screen.findByRole('dialog', { name: 'Detalhes da notificação' });
        expect(screen.queryByRole('dialog', { name: /Detalhes da transação/ })).toBeNull();
    });
});
