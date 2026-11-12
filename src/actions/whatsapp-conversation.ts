'use server';
import { apiFetch } from '@/lib/api/client';
import {
    conversationPhoneSchema,
    sendTemplateInputSchema,
    sendTextInputSchema,
    whatsappConversationSchema,
} from '@/lib/api/schemas/whatsapp-conversation';
import { whatsappActionResult as result } from '@/lib/api/whatsapp-action-result';
import { z } from 'zod';

const invalid = { ok: false as const, message: 'Revise os dados da mensagem.' };

export async function loadWhatsAppConversationAction(connectionId: string, phone: string) {
    if (
        !z.uuid().safeParse(connectionId).success ||
        !conversationPhoneSchema.safeParse(phone).success
    )
        return invalid;
    return result(() =>
        apiFetch(
            `/company/whatsapp/${connectionId}/conversation?${new URLSearchParams({ phone })}`,
            whatsappConversationSchema,
        ),
    );
}
export async function sendWhatsAppTextAction(input: unknown) {
    const body = sendTextInputSchema.safeParse(input);
    if (!body.success) return invalid;
    const { connectionId, ...payload } = body.data;
    return result(() =>
        apiFetch(`/company/whatsapp/${connectionId}/messages`, whatsappConversationSchema, {
            method: 'POST',
            body: payload,
        }),
    );
}
export async function sendWhatsAppTemplateAction(input: unknown) {
    const body = sendTemplateInputSchema.safeParse(input);
    if (!body.success) return invalid;
    const { connectionId, ...payload } = body.data;
    return result(() =>
        apiFetch(
            `/company/whatsapp/${connectionId}/messages/template`,
            whatsappConversationSchema,
            { method: 'POST', body: payload },
        ),
    );
}
