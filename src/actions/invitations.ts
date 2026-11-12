'use server';

import { stateFromZodError, type FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    deliveryResultSchema,
    invitationTemplateStatusSchema,
    inviteInputSchema,
} from '@/lib/api/schemas/invitation';
import { whatsappActionResult } from '@/lib/api/whatsapp-action-result';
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
function deliveryState(deliveryStatus: 'PENDING' | 'SENT' | 'FAILED'): InvitationFormState {
    if (deliveryStatus === 'PENDING')
        return {
            ok: true,
            title: 'Convite registrado',
            message: 'O convite foi registrado e aguarda envio pelo canal escolhido.',
        };
    if (deliveryStatus === 'FAILED')
        return {
            ok: false,
            title: 'Convite criado, envio não concluído',
            invitationSaved: true,
            message: 'O convite foi salvo, mas o envio falhou. Reenvie pela lista de usuários.',
        };
    return {
        ok: true,
        title: 'Convite enviado',
        message: 'O convite foi enviado pelo canal selecionado.',
    };
}
export async function inviteUserAction(
    _previous: FormState,
    formData: FormData,
): Promise<InvitationFormState> {
    const parsed = inviteInputSchema.safeParse({
        ...Object.fromEntries(formData),
        deliveryChannels: formData.getAll('deliveryChannels'),
    });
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
/** Consulta qual template de WhatsApp será usado nos convites e se o envio pode seguir. */
export async function loadInvitationTemplateStatusAction() {
    return whatsappActionResult(() =>
        apiFetch('/company/whatsapp/templates/bindings/invitation', invitationTemplateStatusSchema),
    );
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
