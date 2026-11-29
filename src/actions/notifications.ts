'use server';
import type { FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    notificationPageSchema,
    notificationPreferencesSchema,
    type NotificationPage,
} from '@/lib/api/schemas/notification';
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

export async function saveNotificationPreferencesAction(
    _previous: FormState,
    data: FormData,
): Promise<FormState> {
    const raw = data.get('preferences');
    if (typeof raw !== 'string' || raw.length > 4000)
        return { ok: false, message: 'Preferências inválidas.' };
    let input: unknown;
    try {
        input = JSON.parse(raw);
    } catch {
        return { ok: false, message: 'Preferências inválidas.' };
    }
    const parsed = notificationPreferencesSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: 'Preferências inválidas.' };
    try {
        await apiFetch('/notifications/preferences', z.undefined(), {
            method: 'PUT',
            body: { preferences: parsed.data },
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/meu-perfil');
    return { ok: true, message: 'Preferências atualizadas.' };
}
