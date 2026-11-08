'use server';
import type { FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import { notificationPageSchema, type NotificationPage } from '@/lib/api/schemas/notification';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
export async function markNotificationReadAction(id: string): Promise<FormState> {
    if (!z.uuid().safeParse(id).success) return { ok: false, message: 'Notificação inválida.' };
    try {
        await apiFetch(`/notifications/${id}/read`, z.undefined(), { method: 'PATCH' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/meu-perfil');
    revalidatePath('/home');
    return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<FormState> {
    try {
        await apiFetch('/notifications/read-all', z.undefined(), { method: 'PATCH' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/meu-perfil');
    revalidatePath('/home');
    return { ok: true };
}

export async function loadNotificationPreviewAction(
    unreadOnly: boolean,
): Promise<NotificationPage> {
    return apiFetch(
        `/notifications?page=1&pageSize=5&unreadOnly=${unreadOnly === true}`,
        notificationPageSchema,
    );
}
