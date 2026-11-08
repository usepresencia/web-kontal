'use server';

import { stateFromZodError, type FormState } from '@/lib/_utils/form';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import { meSchema, profileInputSchema } from '@/lib/api/schemas/session';
import { requireSession } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';

/** Atualiza somente nome e telefone do usuário da sessão. */
export async function updateProfileAction(
    _prev: FormState,
    formData: FormData,
): Promise<FormState> {
    await requireSession();
    const parsed = profileInputSchema.safeParse({
        name: formData.get('name'),
        phone: formData.get('phone'),
    });
    if (!parsed.success) return stateFromZodError(parsed.error);
    try {
        await apiFetch('/auth/me', meSchema, { method: 'PUT', body: parsed.data, tenant: false });
    } catch (error) {
        return stateFromApiError(error);
    }
    revalidatePath('/meu-perfil');
    revalidatePath('/', 'layout');
    return {
        ok: true,
        title: 'Perfil atualizado',
        message: 'Seus dados foram atualizados com sucesso.',
    };
}
