'use server';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    autoRepliesSchema,
    autoReplyKindSchema,
    type AutoReply,
} from '@/lib/api/schemas/whatsapp-auto-reply';
import { z } from 'zod';

export type AutoReplyResult = { ok: true } | { ok: false; message: string };

const replySchema = z.strictObject({
    text: z.string().trim().min(1).max(1024),
    button: z.string().trim().min(1).max(20),
});

export async function loadAutoRepliesAction(): Promise<AutoReply[]> {
    return apiFetch('/company/whatsapp/auto-replies', autoRepliesSchema);
}

/** Grava o texto e o botão da resposta automática ao aceite ou à recusa. */
export async function saveAutoReplyAction(
    kind: z.infer<typeof autoReplyKindSchema>,
    reply: { text: string; button: string },
): Promise<AutoReplyResult> {
    const parsedKind = autoReplyKindSchema.safeParse(kind);
    const parsed = replySchema.safeParse(reply);
    if (!parsedKind.success || !parsed.success)
        return { ok: false, message: 'Confira o texto (até 1024 caracteres) e o botão (até 20).' };
    try {
        await apiFetch(`/company/whatsapp/auto-replies/${parsedKind.data}`, z.undefined(), {
            method: 'PUT',
            body: parsed.data,
        });
    } catch (error) {
        const state = stateFromApiError(error);
        return { ok: false, message: state.message ?? 'Não foi possível salvar.' };
    }
    return { ok: true };
}
