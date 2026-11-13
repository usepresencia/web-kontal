'use client';

import {
    loadNotificationPreviewAction,
    markAllNotificationsReadAction,
    markNotificationReadAction,
} from '@/actions/notifications';
import { Pagination } from '@/lib/_components/pagination';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import { usePaginationQuery } from '@/lib/_hooks/use-pagination-query';
import { cn } from '@/lib/_utils/cn';
import { formatDateTime } from '@/lib/_utils/dates';
import { notify } from '@/lib/_utils/notify';
import type { NotificationPage, UserNotification } from '@/lib/api/schemas/notification';
import { Bell, CheckCheck, UserRoundPlus } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { NotificationDetailsDialog } from './notification-details-dialog';

export function notificationTime(createdAt: string, now: number | null): string {
    const date = new Date(createdAt);
    if (now === null) return formatDateTime(createdAt);
    const minutes = Math.max(0, Math.floor((now - date.getTime()) / 60_000));
    if (minutes < 1) return 'agora';
    if (minutes < 60) return `há ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.floor(hours / 24);
    return days === 1 ? 'ontem' : `há ${days} dias`;
}

export function NotificationPanel({
    page,
    unreadOnly = false,
    preview = false,
    onNavigate,
    onSelect,
}: {
    page: NotificationPage;
    unreadOnly?: boolean;
    preview?: boolean;
    onNavigate?: () => void;
    onSelect?: (notification: UserNotification) => void;
}) {
    const [selected, setSelected] = useState<UserNotification | null>(null);
    const filterRef = useRef<HTMLButtonElement>(null);
    const pagination = usePaginationQuery();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [previewFilter, setPreviewFilter] = useState<'all' | 'unread'>('all');
    const filter = preview ? previewFilter : unreadOnly ? 'unread' : 'all';
    const [previewData, setPreviewData] = useState(page);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        if (!preview) return;
        if (filter === 'all') {
            setPreviewData(page);
            setLoading(false);
            return;
        }
        let active = true;
        setLoading(true);
        loadNotificationPreviewAction(true)
            .then(result => {
                if (active) setPreviewData(result);
            })
            .catch(() => {
                if (active) notify('error', 'Não foi possível carregar as notificações.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [preview, filter, page]);
    const setFilter = (value: 'all' | 'unread') => {
        if (preview) {
            setPreviewFilter(value);
            return;
        }
        const params = new URLSearchParams(searchParams.toString());
        params.set('unreadOnly', String(value === 'unread'));
        params.set('page', '1');
        startTransition(() => router.push(`${pathname}?${params.toString()}`));
    };
    const [now, setNow] = useState<number | null>(null);
    const [pending, startTransition] = useTransition();
    const [data, markRead] = useOptimistic(
        preview ? previewData : page,
        (current, id: string | null) => {
            const changed = current.items.filter(
                item => !item.readAt && (id === null || item.id === id),
            ).length;
            return {
                ...current,
                items: current.items.map(item =>
                    id === null || item.id === id
                        ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
                        : item,
                ),
                unreadCount: id === null ? 0 : Math.max(0, current.unreadCount - changed),
                total:
                    filter === 'unread'
                        ? id === null
                            ? 0
                            : Math.max(0, current.total - changed)
                        : current.total,
            };
        },
    );
    useEffect(() => {
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 60_000);
        return () => window.clearInterval(timer);
    }, []);
    const unread = data.unreadCount;
    const filtered = filter === 'unread' ? data.items.filter(item => !item.readAt) : data.items;
    const markAll = () =>
        startTransition(async () => {
            markRead(null);
            try {
                const result = await markAllNotificationsReadAction();
                if (!result.ok)
                    notify('error', result.message ?? 'Não foi possível marcar as notificações.');
            } catch {
                notify('error', 'Não foi possível marcar as notificações. Tente novamente.');
            }
        });
    return (
        <>
            <section
                aria-label="Painel de notificações"
                className={cn(
                    'bg-card flex min-h-0 flex-col overflow-hidden rounded-2xl',
                    preview && 'flex-1',
                )}
            >
                <div className="border-border/60 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
                    <h2 className="font-display text-base font-semibold">Notificações</h2>
                    <button
                        type="button"
                        disabled={pending || unread === 0}
                        onClick={markAll}
                        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-2 rounded-md text-xs font-semibold outline-none focus-visible:ring-2 disabled:cursor-default disabled:opacity-50 sm:text-sm"
                    >
                        <CheckCheck className="size-4" aria-hidden="true" />
                        Marcar todas como lidas
                    </button>
                </div>
                <div
                    className="border-border/60 flex shrink-0 items-center gap-2 border-b px-4 py-2.5"
                    role="group"
                    aria-label="Filtrar notificações"
                >
                    <button
                        type="button"
                        ref={filterRef}
                        aria-pressed={filter === 'all'}
                        onClick={() => setFilter('all')}
                        className={cn(
                            'focus-visible:ring-ring rounded-full px-4 py-1.5 text-sm font-semibold outline-none focus-visible:ring-2',
                            filter === 'all'
                                ? 'bg-primary text-card'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Todas
                    </button>
                    <button
                        type="button"
                        aria-pressed={filter === 'unread'}
                        onClick={() => setFilter('unread')}
                        className={cn(
                            'focus-visible:ring-ring rounded-full px-4 py-1.5 text-sm font-semibold outline-none focus-visible:ring-2',
                            filter === 'unread'
                                ? 'bg-primary text-card'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Não lidas ({unread})
                    </button>
                </div>
                <div
                    className={cn(
                        'scrollbar-hidden relative isolate min-h-0 overflow-y-auto overscroll-contain',
                        preview ? 'max-h-104 flex-1' : 'max-h-[max(20rem,calc(100dvh-24rem))]',
                    )}
                >
                    <LoadingOverlay
                        isLoading={loading}
                        scope="container"
                        message="Carregando notificações…"
                    />
                    {filtered.length ? (
                        <ul className="divide-border/60 divide-y">
                            {filtered.map(item => {
                                const Icon = item.type !== 'INFO' ? UserRoundPlus : Bell;
                                return (
                                    <li
                                        key={item.id}
                                        className={cn(
                                            item.readAt ? 'bg-background/30' : 'bg-accent/5',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            aria-haspopup={item.titleId ? undefined : 'dialog'}
                                            className="focus-visible:ring-ring hover:bg-primary/5 flex w-full items-start gap-3 px-4 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset sm:px-5"
                                            onClick={() => {
                                                if (pending) return;
                                                if (item.titleId) {
                                                    router.push(
                                                        `/operacoes/titulos/${item.titleId}`,
                                                    );
                                                    onNavigate?.();
                                                } else if (onSelect) onSelect(item);
                                                else setSelected(item);
                                                if (!item.readAt)
                                                    startTransition(async () => {
                                                        markRead(item.id);
                                                        try {
                                                            const result =
                                                                await markNotificationReadAction(
                                                                    item.id,
                                                                );
                                                            if (!result.ok)
                                                                notify(
                                                                    'error',
                                                                    result.message ??
                                                                        'Não foi possível marcar como lida.',
                                                                );
                                                        } catch {
                                                            notify(
                                                                'error',
                                                                'Não foi possível marcar como lida.',
                                                            );
                                                        }
                                                    });
                                            }}
                                        >
                                            <span className="bg-background text-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                                                <Icon className="size-5" aria-hidden="true" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="font-display block text-sm font-semibold wrap-break-word sm:text-base">
                                                    {item.title}
                                                </span>
                                                <span className="text-muted-foreground mt-1 block text-sm leading-relaxed wrap-break-word">
                                                    {item.description}
                                                </span>
                                                <time
                                                    dateTime={item.createdAt}
                                                    className="text-muted-foreground/75 mt-2 block text-xs"
                                                >
                                                    {notificationTime(item.createdAt, now)}
                                                </time>
                                            </span>
                                            {!item.readAt && (
                                                <span
                                                    className="bg-accent mt-2 size-2.5 shrink-0 rounded-full"
                                                    aria-label="Não lida"
                                                />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-muted-foreground px-5 py-12 text-center text-sm">
                            {filter === 'unread'
                                ? 'Nenhuma notificação não lida.'
                                : 'Nenhuma notificação por enquanto.'}
                        </p>
                    )}
                </div>
                {!preview && (
                    <div className="p-4">
                        <Pagination
                            page={data.page}
                            pageSize={data.pageSize}
                            total={data.total}
                            onPageChange={pagination.onPageChange}
                            onPageSizeChange={pagination.onPageSizeChange}
                            pageSizeLabel="Notificações por página:"
                        />
                    </div>
                )}
                {preview && (
                    <Link
                        href="/meu-perfil?secao=notificacoes"
                        onClick={onNavigate}
                        className="border-border/60 text-muted-foreground hover:text-foreground focus-visible:ring-ring block shrink-0 border-t px-4 py-4 text-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                        Ver todas as notificações
                    </Link>
                )}
            </section>
            {!onSelect && (
                <NotificationDetailsDialog
                    notification={selected}
                    onClose={() => setSelected(null)}
                    onRestoreFocus={() => filterRef.current?.focus()}
                />
            )}
        </>
    );
}
