'use client';

import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    MODAL_CLASS,
} from '@/lib/_components/ui/dialog';
import type { UserNotification } from '@/lib/api/schemas/notification';
import { Bell, CalendarDays } from 'lucide-react';

export function NotificationDetailsDialog({
    notification,
    onClose,
    onRestoreFocus,
}: {
    notification: UserNotification | null;
    onClose: () => void;
    onRestoreFocus?: () => void;
}) {
    return (
        <Dialog
            open={notification !== null}
            onOpenChange={open => {
                if (!open) onClose();
            }}
        >
            <DialogContent
                className={`${MODAL_CLASS} w-[calc(100%-2rem)]`}
                onCloseAutoFocus={event => {
                    if (onRestoreFocus) {
                        event.preventDefault();
                        onRestoreFocus();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Bell className="size-5" aria-hidden="true" />
                        Detalhes da notificação
                    </DialogTitle>
                    <DialogDescription>Confira as informações desta atualização.</DialogDescription>
                </DialogHeader>
                {notification && (
                    <div className="space-y-4">
                        <div className="bg-background/60 rounded-2xl p-4 sm:p-5">
                            <h3 className="font-display text-lg font-semibold break-words">
                                {notification.title}
                            </h3>
                            <p className="text-muted-foreground mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap">
                                {notification.description}
                            </p>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-2 text-xs">
                            <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                            <time dateTime={notification.createdAt}>
                                {new Intl.DateTimeFormat('pt-BR', {
                                    dateStyle: 'long',
                                    timeStyle: 'short',
                                    timeZone: 'America/Sao_Paulo',
                                }).format(new Date(notification.createdAt))}
                            </time>
                        </p>
                    </div>
                )}
                <DialogFooter className="flex-wrap">
                    <DialogClose asChild>
                        <Button type="button" variant="cancel" size="action">
                            Fechar
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
