'use client';
import { Popover, PopoverContent, PopoverTrigger } from '@/lib/_components/ui/popover';
import type { NotificationPage, UserNotification } from '@/lib/api/schemas/notification';
import { Bell } from 'lucide-react';
import { useRef, useState } from 'react';
import { NotificationDetailsDialog } from '../../../../lib/_components/notifications/notification-details-dialog';
import { NotificationPanel } from '../../../../lib/_components/notifications/notification-panel';

export function NotificationBell({ notifications }: { notifications: NotificationPage }) {
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<UserNotification | null>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const unread = notifications.unreadCount;
    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        ref={triggerRef}
                        type="button"
                        aria-label={unread ? `Notificações, ${unread} não lidas` : 'Notificações'}
                        className="bg-card text-foreground focus-visible:ring-ring data-[state=open]:bg-primary data-[state=open]:text-accent relative flex size-10 shrink-0 items-center justify-center rounded-full shadow-sm transition-colors outline-none focus-visible:ring-2"
                    >
                        <Bell className="size-4" aria-hidden="true" />
                        {unread > 0 && (
                            <span
                                aria-hidden="true"
                                className="bg-accent absolute top-1.5 right-1.5 size-2 rounded-full"
                            />
                        )}
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    onCloseAutoFocus={event => {
                        if (selected) event.preventDefault();
                    }}
                    align="end"
                    collisionPadding={8}
                    aria-label="Notificações"
                    className="flex max-h-[min(42rem,calc(100dvh-1rem),var(--radix-popover-content-available-height))] w-[calc(100vw-1rem)] max-w-lg flex-col overflow-hidden rounded-2xl border-0 p-0 shadow-sm"
                >
                    <NotificationPanel
                        page={notifications}
                        preview
                        onSelect={notification => {
                            setSelected(notification);
                            setOpen(false);
                        }}
                        onNavigate={() => setOpen(false)}
                    />
                </PopoverContent>
            </Popover>
            <NotificationDetailsDialog
                notification={selected}
                onClose={() => setSelected(null)}
                onRestoreFocus={() => triggerRef.current?.focus()}
            />
        </>
    );
}
