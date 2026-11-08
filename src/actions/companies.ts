'use server';

import { formDataToObject, stateFromZodError, type FormState } from '@/lib/_utils/form';
import { SUCCESS } from '@/lib/_utils/toast-messages';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import { companyInputSchema, companySchema } from '@/lib/api/schemas/company';
import { isPlatformAdmin, requireSession } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

/** O layout também é invalidado para atualizar o nome da empresa na sidebar. */
function revalidateCompanyViews(): void {
    revalidatePath('/meu-perfil');
    revalidatePath('/plataforma/empresas');
    revalidatePath('/', 'layout');
}

const FORBIDDEN_MESSAGE = 'Apenas o administrador da plataforma pode fazer isso.';
const FALLBACK_MESSAGE = 'Não foi possível concluir a operação. Tente novamente.';

/** Cria uma empresa (apenas administrador da plataforma; a API confirma). */
export async function createCompanyAction(
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    if (!isPlatformAdmin(await requireSession())) return { ok: false, message: FORBIDDEN_MESSAGE };
    const parsed = companyInputSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch('/companies', companySchema, {
            method: 'POST',
            body: parsed.data,
            tenant: false,
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/plataforma/empresas');
    return { ok: true, ...SUCCESS.companyCreated };
}

/** Atualiza os dados da empresa ativa. */
export async function updateCompanyAction(
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    const parsed = companyInputSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return stateFromZodError(parsed.error);

    try {
        await apiFetch('/company', companySchema, { method: 'PUT', body: parsed.data });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateCompanyViews();
    return { ok: true, ...SUCCESS.companyUpdated };
}

/** Desativa uma empresa (apenas administrador da plataforma; a API confirma). */
export async function deactivateCompanyAction(companyId: string): Promise<FormState> {
    if (!isPlatformAdmin(await requireSession())) return { ok: false, message: FORBIDDEN_MESSAGE };
    if (!z.uuid().safeParse(companyId).success) return { ok: false, message: FALLBACK_MESSAGE };

    try {
        await apiFetch('/companies/' + companyId, z.undefined(), {
            method: 'DELETE',
            tenant: false,
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/plataforma/empresas');
    return { ok: true };
}

export async function uploadLogoAction(data: FormData): Promise<FormState> {
    const file = data.get('file');
    if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024)
        return { ok: false, message: 'A imagem deve ter no máximo 2 MB.' };
    try {
        await apiFetch('/company/logo/upload', companySchema, {
            method: 'POST',
            body: { data: Buffer.from(await file.arrayBuffer()).toString('base64') },
        });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateCompanyViews();
    return { ok: true };
}

/** Remove o logo da empresa ativa. */
export async function removeLogoAction(): Promise<FormState> {
    try {
        await apiFetch('/company/logo', z.undefined(), { method: 'DELETE' });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidateCompanyViews();
    return { ok: true };
}
