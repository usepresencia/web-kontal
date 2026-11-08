'use server';

import { stateFromZodError, type FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import { deliveryResultSchema, inviteInputSchema } from '@/lib/api/schemas/invitation';
import { writeTenantId } from '@/lib/auth/session-cookies';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

function invitationError(error: unknown): FormState {
    if (error instanceof ApiError && error.code === 'EMAIL_NOT_CONFIGURED')
        return { ok: false, message: error.message };
    return stateFromApiError(error);
}

export type InvitationFormState = FormState & { invitationSaved?: boolean };

const invalidId = (): FormState => ({ ok: false, message: 'Convite inválido.' });
function deliveryState(deliveryStatus: 'SENT' | 'FAILED'): InvitationFormState {
    if (deliveryStatus === 'FAILED')
        return {
            ok: false,
            title: 'Convite criado, e-mail não enviado',
            invitationSaved: true,
            message: 'O convite foi salvo, mas o envio falhou. Reenvie pela lista de usuários.',
        };
    return {
        ok: true,
        title: 'Convite enviado',
        message: 'O convite foi enviado para o e-mail informado.',
    };
}
export async function inviteUserAction(
    _previous: FormState,
    formData: FormData,
): Promise<InvitationFormState> {
    const parsed = inviteInputSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);
    try {
        const result = await apiFetch('/company/invitations', deliveryResultSchema, {
            method: 'POST',
            body: parsed.data,
        });
        revalidatePath('/meu-perfil');
        return deliveryState(result.deliveryStatus);
    } catch (error) {
        return invitationError(error);
    }
}
export async function resendInvitationAction(id: string): Promise<FormState> {
    if (!z.uuid().safeParse(id).success) return invalidId();
    try {
        const result = await apiFetch(`/company/invitations/${id}/resend`, deliveryResultSchema, {
            method: 'POST',
        });
        revalidatePath('/meu-perfil');
        return deliveryState(result.deliveryStatus);
    } catch (error) {
        return invitationError(error);
    }
}
export async function revokeInvitationAction(id: string): Promise<FormState> {
    if (!z.uuid().safeParse(id).success) return invalidId();
    try {
        await apiFetch(`/company/invitations/${id}`, z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return invitationError(error);
    }
    revalidatePath('/meu-perfil');
    return { ok: true, message: 'O convite foi cancelado.' };
}
export async function acceptInvitationAction(id: string): Promise<FormState> {
    if (!z.uuid().safeParse(id).success) return invalidId();
    let companyId: string;
    try {
        const result = await apiFetch(
            `/invitations/${id}/accept`,
            z.object({ companyId: z.uuid() }),
            { method: 'POST', tenant: false },
        );
        companyId = result.companyId;
    } catch (error) {
        return invitationError(error);
    }
    await writeTenantId(companyId);
    revalidatePath('/', 'layout');
    redirect('/home');
}
