'use server';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import { partyConsentSchema, type PartyConsent } from '@/lib/api/schemas/party-consent';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type ConsentActionResult =
    { ok: true } | { ok: false; message: string; needsConfirmation?: boolean };

const idSchema = z.uuid();
const bodySchema = z.strictObject({
    email: z.boolean(),
    whatsapp: z.boolean(),
    confirmOverride: z.boolean().optional(),
});

export async function loadPartyConsentAction(partyId: string): Promise<PartyConsent> {
    const id = idSchema.parse(partyId);
    return apiFetch(`/parties/${id}/consent`, partyConsentSchema);
}

/** Grava os checkboxes do cadastro; devolve `needsConfirmation` ao reativar quem optou por sair. */
export async function savePartyConsentAction(
    partyId: string,
    input: z.input<typeof bodySchema>,
): Promise<ConsentActionResult> {
    const id = idSchema.safeParse(partyId);
    const body = bodySchema.safeParse(input);
    if (!id.success || !body.success) return { ok: false, message: 'Confira os dados informados.' };
    try {
        await apiFetch(`/parties/${id.data}/consent`, z.undefined(), {
            method: 'PUT',
            body: body.data,
        });
    } catch (error) {
        if (error instanceof ApiError && error.status === 409)
            return { ok: false, needsConfirmation: true, message: error.message };
        const state = stateFromApiError(error);
        return { ok: false, message: state.message ?? 'Não foi possível salvar.' };
    }
    revalidatePath('/cadastros/clientes-fornecedores');
    return { ok: true };
}

export async function requestWhatsAppConsentAction(partyId: string): Promise<ConsentActionResult> {
    const id = idSchema.safeParse(partyId);
    if (!id.success) return { ok: false, message: 'Cadastro inválido.' };
    try {
        await apiFetch(`/parties/${id.data}/consent/whatsapp/request`, z.undefined(), {
            method: 'POST',
        });
    } catch (error) {
        const state = stateFromApiError(error);
        return { ok: false, message: state.message ?? 'Não foi possível enviar o pedido.' };
    }
    return { ok: true };
}
