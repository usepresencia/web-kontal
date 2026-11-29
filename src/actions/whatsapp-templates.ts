'use server';
import { TEMPLATE_USAGES } from '@/app/(app)/meu-perfil/_utils/template-usage';
import { apiFetch } from '@/lib/api/client';
import {
    templateDraftSchema,
    templateIdSchema,
    templatePageSchema,
} from '@/lib/api/schemas/whatsapp-template';
import { whatsappActionResult as result } from '@/lib/api/whatsapp-action-result';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
const idSchema = templateIdSchema;
export async function loadWhatsAppTemplatesAction(input: unknown) {
    const query = z
        .strictObject({
            page: z.number().int().min(1),
            pageSize: z.number().int().min(1).max(100),
            search: z.string().max(100),
            status: z.enum([
                'ALL',
                'APPROVED',
                'READY',
                'PENDING',
                'REJECTED',
                'PAUSED',
                'DISABLED',
                'IN_APPEAL',
                'PENDING_DELETION',
            ]),
        })
        .safeParse(input);
    if (!query.success) return { ok: false as const, message: 'Filtros inválidos.' };
    return result(() =>
        apiFetch(
            `/company/whatsapp/templates?${new URLSearchParams(Object.fromEntries(Object.entries(query.data).map(([key, value]) => [key, String(value)])))}`,
            templatePageSchema,
        ),
    );
}
export async function saveWhatsAppTemplateAction(input: unknown, id?: string) {
    const body = templateDraftSchema.safeParse(input);
    if (!body.success || (id && !idSchema.safeParse(id).success))
        return { ok: false as const, message: 'Revise os dados do template.' };
    const response = await result(() =>
        apiFetch(
            `/company/whatsapp/templates${id ? `/${id}` : ''}`,
            z.object({ id: z.string(), status: z.string() }),
            { method: id ? 'PUT' : 'POST', body: body.data },
        ),
    );
    if (response.ok) revalidatePath('/meu-perfil');
    return response;
}
export async function deleteWhatsAppTemplateAction(id: string) {
    if (!idSchema.safeParse(id).success)
        return { ok: false as const, message: 'Template inválido.' };
    return result(() =>
        apiFetch(`/company/whatsapp/templates/${id}`, z.undefined(), { method: 'DELETE' }),
    );
}
export async function bindWhatsAppTemplateAction(purpose: unknown, templateId: unknown) {
    const p = z.enum(TEMPLATE_USAGES).safeParse(purpose),
        id = idSchema.nullable().safeParse(templateId);
    if (!p.success || !id.success) return { ok: false as const, message: 'Seleção inválida.' };
    return result(() =>
        apiFetch(`/company/whatsapp/templates/bindings/${p.data}`, z.undefined(), {
            method: 'PUT',
            body: { templateId: id.data },
        }),
    );
}
export async function uploadWhatsAppTemplateMediaAction(form: FormData) {
    const file = form.get('file');
    if (
        !(file instanceof File) ||
        !['image/png', 'image/jpeg', 'video/mp4', 'application/pdf'].includes(file.type) ||
        !file.size ||
        file.size > (file.type.startsWith('image/') ? 5 : 16) * 1024 * 1024
    )
        return {
            ok: false as const,
            message: 'Envie uma imagem até 5 MB ou um MP4/PDF até 16 MB.',
        };
    const body = new FormData();
    body.set('file', file);
    return result(() =>
        apiFetch('/company/whatsapp/templates/media', z.object({ mediaId: z.uuid() }), {
            method: 'POST',
            body,
        }),
    );
}
