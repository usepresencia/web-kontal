'use server';
import type { FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import {
    metaConnectionInputSchema,
    whatsappAuthorizationSchema,
    whatsappConnectionSchema,
    whatsappConnectionsSchema,
    whatsappQrSchema,
} from '@/lib/api/schemas/whatsapp';
import { whatsappActionResult as result } from '@/lib/api/whatsapp-action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export async function loadWhatsAppConnectionsAction() {
    return result(() => apiFetch('/company/whatsapp', whatsappConnectionsSchema));
}
export async function startEvolutionAction() {
    return result(() =>
        apiFetch('/company/whatsapp/evolution/start', whatsappQrSchema, { method: 'POST' }),
    );
}
export async function regenerateWhatsAppQrAction(id: string) {
    if (!z.uuid().safeParse(id).success)
        return { ok: false as const, message: 'Conexão inválida.' };
    return result(() =>
        apiFetch(`/company/whatsapp/${id}/qrcode`, whatsappQrSchema, { method: 'POST' }),
    );
}
export async function authorizeMetaAction() {
    return result(() =>
        apiFetch('/company/whatsapp/meta/authorize', whatsappAuthorizationSchema, {
            method: 'POST',
        }),
    );
}
export async function connectMetaAction(input: unknown) {
    const parsed = metaConnectionInputSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false as const,
            message: 'A Meta não devolveu uma autorização válida. Inicie novamente.',
        };
    return result(() =>
        apiFetch('/company/whatsapp/meta/connect', whatsappConnectionSchema, {
            method: 'POST',
            body: parsed.data,
        }),
    );
}
export async function refreshWhatsAppAction(id: string) {
    if (!z.uuid().safeParse(id).success)
        return { ok: false as const, message: 'Conexão inválida.' };
    return result(() =>
        apiFetch(`/company/whatsapp/${id}/refresh`, whatsappConnectionSchema, { method: 'POST' }),
    );
}
export async function disconnectWhatsAppAction(id: string): Promise<FormState> {
    if (!z.uuid().safeParse(id).success) return { ok: false, message: 'Conexão inválida.' };
    const response = await result(() =>
        apiFetch(`/company/whatsapp/${id}`, z.undefined(), { method: 'DELETE' }),
    );
    if (!response.ok) return response;
    revalidatePath('/meu-perfil');
    return { ok: true, message: 'WhatsApp desconectado.' };
}
