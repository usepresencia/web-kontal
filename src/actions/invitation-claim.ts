'use server';
import { createSessionAction } from '@/actions/session';
import { type FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    invitationPreviewSchema,
    type InvitationPreview,
} from '@/lib/api/schemas/invitation-claim';
import { clearSession, writeReturnPath, writeTenantId } from '@/lib/auth/session-cookies';
import { kontalApiUrl, presenciaUrl } from '@/lib/config/env';
import { revalidatePath } from 'next/cache';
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

/** Define a senha de quem entrou pelo link do convite e grava a sessão nova que a API devolve. */
export async function setPasswordAction(password: string): Promise<FormState> {
    if (password.length < MIN_PASSWORD) return { ok: false, message: 'Use ao menos 8 caracteres.' };
    let idToken: string;
    try {
        ({ idToken } = await apiFetch('/auth/password', z.object({ idToken: z.string().min(1) }), {
            method: 'POST',
            body: { password },
            tenant: false,
        }));
    } catch (error) {
        return stateFromApiError(error);
    }
    // A senha revoga a sessão aberta pelo link; sem a nova, o aceite voltaria 401.
    const session = await createSessionAction(idToken);
    return session.ok
        ? { ok: true }
        : { ok: false, message: 'Senha salva. Entre de novo pelo link do convite.' };
}

/**
 * Aceita o convite aberto pelo link e entra na empresa. Separa o caso do e-mail de outra conta,
 * que a tela resolve trocando de conta, dos demais erros.
 */
export async function acceptFromLinkAction(
    id: string,
): Promise<{ ok: false; otherAccount: boolean; message?: string }> {
    if (!z.uuid().safeParse(id).success)
        return { ok: false, otherAccount: false, message: 'Convite inválido.' };
    let companyId: string;
    try {
        ({ companyId } = await apiFetch(
            `/invitations/${id}/accept`,
            z.object({ companyId: z.uuid() }),
            { method: 'POST', tenant: false },
        ));
    } catch (error) {
        if (error instanceof ApiError && error.code === 'FORBIDDEN')
            return { ok: false, otherAccount: true };
        const state = stateFromApiError(error);
        return { ok: false, otherAccount: false, message: state.message };
    }
    await writeTenantId(companyId);
    revalidatePath('/', 'layout');
    redirect('/home');
}

/** Sai da sessão atual e do Presencia, guardando a volta ao convite para entrar com outra conta. */
export async function switchAccountAction(token: string): Promise<void> {
    if (!tokenSchema.safeParse(token).success) return;
    await clearSession();
    await writeReturnPath(`/convites/${token}`);
    redirect(`${presenciaUrl() ?? ''}/api/logout`);
}

/** Quem já tem senha entra pelo login do Presencia e volta para o convite. */
export async function loginToAcceptAction(token: string): Promise<void> {
    if (!tokenSchema.safeParse(token).success) return;
    await writeReturnPath(`/convites/${token}`);
    redirect(`${presenciaUrl() ?? ''}/login?next=kontal`);
}
