'use server';
import { logoutAction } from '@/actions/session';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    invitationPreviewSchema,
    type InvitationPreview,
} from '@/lib/api/schemas/invitation-claim';
import { LOGIN_PATH } from '@/lib/auth/paths';
import { writeReturnPath, writeTenantId } from '@/lib/auth/session-cookies';
import { appUrl, authIssuer, kontalApiUrl } from '@/lib/config/env';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,100}$/);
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

/** Login do Kontal com a volta ao convite. */
const loginToInvitation = (token: string) =>
    `${LOGIN_PATH}?returnTo=${encodeURIComponent(`/convites/${token}`)}`;

const OPEN_FAILED = {
    ok: false as const,
    message: 'Não foi possível abrir o convite. Tente de novo.',
};

/**
 * Pede à api-kontal o código da primeira senha e monta o endereço da tela do auth, que grava a
 * senha, abre a sessão central e volta ao convite passando pelo login.
 */
export async function createPasswordUrlAction(
    token: string,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
    if (!tokenSchema.safeParse(token).success) return { ok: false, message: 'Convite inválido.' };
    try {
        const response = await fetch(endpoint(token, '/password-code'), {
            method: 'POST',
            cache: 'no-store',
        });
        const body = (await response.json()) as { code?: string; message?: string };
        if (!response.ok || !body.code)
            return { ok: false, message: body.message ?? OPEN_FAILED.message };
        const fragment = new URLSearchParams({
            code: body.code,
            returnTo: appUrl() + loginToInvitation(token),
        });
        return { ok: true, url: `${authIssuer()}/password/create#${fragment}` };
    } catch {
        return OPEN_FAILED;
    }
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

/** Sai da sessão atual, guardando a volta ao convite para entrar com outra conta. */
export async function switchAccountAction(token: string): Promise<void> {
    if (!tokenSchema.safeParse(token).success) return;
    await writeReturnPath(`/convites/${token}`);
    await logoutAction();
}

/** Para onde vai quem já tem senha e precisa entrar antes de aceitar. */
export async function loginToAcceptAction(token: string): Promise<{ url: string } | null> {
    return tokenSchema.safeParse(token).success ? { url: loginToInvitation(token) } : null;
}
