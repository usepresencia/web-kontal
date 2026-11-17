'use server';
import { createSessionAction } from '@/actions/session';
import { type FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    invitationPreviewSchema,
    type InvitationPreview,
} from '@/lib/api/schemas/invitation-claim';
import { writeReturnPath } from '@/lib/auth/session-cookies';
import { kontalApiUrl, presenciaUrl } from '@/lib/config/env';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,100}$/);
const MIN_PASSWORD = 8;
const endpoint = (token: string, suffix = '') =>
    `${kontalApiUrl()}/public/invitations/${token}${suffix}`;

/** Convite do link, sem login; token inválido ou convite que não vale mais vira indisponível. */
export async function previewInvitationAction(
    token: string,
): Promise<{ ok: true; data: InvitationPreview } | { ok: false }> {
    if (!tokenSchema.safeParse(token).success) return { ok: false };
    try {
        const response = await fetch(endpoint(token), { cache: 'no-store' });
        if (!response.ok) return { ok: false };
        const body = invitationPreviewSchema.safeParse(await response.json());
        return body.success ? { ok: true, data: body.data } : { ok: false };
    } catch {
        return { ok: false };
    }
}

/** Abre a sessão de quem ainda não tem senha, pelo link do convite. */
export async function startInvitationSessionAction(token: string): Promise<FormState> {
    if (!tokenSchema.safeParse(token).success) return { ok: false, message: 'Convite inválido.' };
    try {
        const response = await fetch(endpoint(token, '/session'), {
            method: 'POST',
            cache: 'no-store',
        });
        const body = (await response.json().catch(() => ({}))) as {
            idToken?: string;
            message?: string;
        };
        if (!response.ok || !body.idToken)
            return { ok: false, message: body.message ?? 'Não foi possível abrir o convite.' };
        const session = await createSessionAction(body.idToken);
        return session.ok
            ? { ok: true }
            : { ok: false, message: 'Não foi possível entrar. Tente de novo.' };
    } catch {
        return { ok: false, message: 'Não foi possível abrir o convite. Tente de novo.' };
    }
}

/** Define a senha de quem entrou pelo link do convite. */
export async function setPasswordAction(password: string): Promise<FormState> {
    if (password.length < MIN_PASSWORD) return { ok: false, message: 'Use ao menos 8 caracteres.' };
    try {
        await apiFetch('/auth/password', z.undefined(), {
            method: 'POST',
            body: { password },
            tenant: false,
        });
        return { ok: true };
    } catch (error) {
        return stateFromApiError(error);
    }
}

/** Quem já tem senha entra pelo login do Presencia e volta para o convite. */
export async function loginToAcceptAction(token: string): Promise<void> {
    if (!tokenSchema.safeParse(token).success) return;
    await writeReturnPath(`/convites/${token}`);
    redirect(`${presenciaUrl() ?? ''}/login?next=kontal`);
}
