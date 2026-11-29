'use client';

import { getTitleAction } from '@/actions/titles';
import { useBusyFlag } from '@/lib/_components/busy-provider';
import { TransactionDialog } from '@/lib/_components/transactions/transaction-dialog';
import { daysAgoLabel, transactionDate } from '@/lib/_utils/dates';
import { notify } from '@/lib/_utils/notify';
import type { UserNotification } from '@/lib/api/schemas/notification';
import type { Title } from '@/lib/api/schemas/title';
import { useEffect, useEffectEvent, useState } from 'react';
import { NotificationDetailsDialog } from './notification-details-dialog';

/**
 * Detalhes de uma notificação em modal: o modal padrão da transação quando o aviso é de um
 * título (carregado ao abrir) ou o diálogo simples da notificação nos demais casos.
 */
export function NotificationDetails({
    notification,
    onClose,
    onRestoreFocus,
}: {
    notification: UserNotification | null;
    onClose: () => void;
    onRestoreFocus?: () => void;
}) {
    const titleId = notification?.titleId ?? null;
    const [title, setTitle] = useState<Title | null>(null);
    const [loading, setLoading] = useState(false);
    const close = useEffectEvent(onClose);
    useBusyFlag(loading, 'Carregando detalhes…');

    useEffect(() => {
        setTitle(null);
        if (!titleId) {
            setLoading(false);
            return;
        }
        let active = true;
        setLoading(true);
        getTitleAction(titleId)
            .catch(() => null)
            .then(found => {
                if (!active) return;
                setLoading(false);
                if (found) setTitle(found);
                else {
                    notify('error', 'Não foi possível abrir o título.');
                    close();
                }
            });
        return () => {
            active = false;
        };
    }, [titleId]);

    return (
        <>
            <NotificationDetailsDialog
                notification={titleId ? null : notification}
                onClose={onClose}
                onRestoreFocus={onRestoreFocus}
            />
            <TransactionDialog
                title={titleId ? title : null}
                ago={title ? daysAgoLabel(transactionDate(title), new Date()) : ''}
                onClose={onClose}
                onRestoreFocus={onRestoreFocus}
            />
        </>
    );
}
