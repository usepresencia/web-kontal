'use server';
import { apiFetch } from '@/lib/api/client';
import { stateFromApiError } from '@/lib/api/form-state';
import {
    eventKindSchema,
    eventRuleSchema,
    reminderDeliveriesPageSchema,
    reminderRuleSchema,
    reminderTemplatesSchema,
    reminderTimingSchema,
    type EventKind,
    type ReminderDeliveriesPage,
    type ReminderDeliveryStatus,
    type ReminderTemplate,
    type ReminderTiming,
} from '@/lib/api/schemas/reminder';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type ReminderActionResult = { ok: true } | { ok: false; message: string };

const days = z.number().int().min(0).max(30);
const sameShape = (rule: { timing?: string; days?: number }) =>
    rule.timing === undefined || rule.days === undefined
        ? true
        : rule.timing === 'ON_DUE'
          ? rule.days === 0
          : rule.days >= 1;

const createSchema = z
    .strictObject({
        kind: z.enum(['PAYABLE', 'RECEIVABLE']),
        timing: reminderTimingSchema,
        days,
    })
    .refine(sameShape);
const updateSchema = z
    .strictObject({
        id: z.uuid(),
        timing: reminderTimingSchema.optional(),
        days: days.optional(),
        isActive: z.boolean().optional(),
        templateId: z.string().min(1).max(100).nullable().optional(),
    })
    .refine(sameShape);

const INVALID: ReminderActionResult = { ok: false, message: 'Confira os dados da regra.' };

async function send(
    path: string,
    init: { method: 'POST' | 'PATCH' | 'DELETE'; body?: unknown },
): Promise<ReminderActionResult> {
    try {
        await apiFetch(path, reminderRuleSchema.or(z.undefined()), init);
    } catch (error) {
        const state = stateFromApiError(error);
        return { ok: false, message: state.message ?? 'Confira os dados da regra.' };
    }
    revalidatePath('/meu-perfil');
    return { ok: true };
}

export async function saveReminderRuleAction(
    input: z.input<typeof createSchema> | z.input<typeof updateSchema>,
): Promise<ReminderActionResult> {
    if ('id' in input) {
        const parsed = updateSchema.safeParse(input);
        if (!parsed.success) return INVALID;
        const { id, ...body } = parsed.data;
        return send(`/company/reminder-rules/${id}`, { method: 'PATCH', body });
    }
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) return INVALID;
    return send('/company/reminder-rules', { method: 'POST', body: parsed.data });
}

export async function deleteReminderRuleAction(id: string): Promise<ReminderActionResult> {
    if (!z.uuid().safeParse(id).success) return INVALID;
    return send(`/company/reminder-rules/${id}`, { method: 'DELETE' });
}

export async function loadReminderDeliveriesAction(
    status: ReminderDeliveryStatus | null,
    page: number,
): Promise<ReminderDeliveriesPage> {
    const params = new URLSearchParams({ page: String(Math.max(1, page)), pageSize: '10' });
    if (status) params.set('status', status);
    return apiFetch(`/company/reminder-deliveries?${params}`, reminderDeliveriesPageSchema);
}

/** Templates de WhatsApp que a regra pode usar no momento informado. */
export async function loadReminderTemplatesAction(
    timing: ReminderTiming,
): Promise<ReminderTemplate[]> {
    const parsed = reminderTimingSchema.parse(timing);
    return apiFetch(`/company/reminder-rules/templates?timing=${parsed}`, reminderTemplatesSchema);
}

const eventPatchSchema = z
    .strictObject({
        isActive: z.boolean().optional(),
        templateId: z.string().min(1).max(100).nullable().optional(),
    })
    .refine(patch => Object.keys(patch).length > 0);

/** Liga, desliga ou escolhe o template de um aviso de movimentação. */
export async function saveEventRuleAction(
    id: string,
    patch: z.input<typeof eventPatchSchema>,
): Promise<ReminderActionResult> {
    const ruleId = z.uuid().safeParse(id);
    const body = eventPatchSchema.safeParse(patch);
    if (!ruleId.success || !body.success)
        return { ok: false, message: 'Confira os dados do aviso.' };
    try {
        await apiFetch(`/company/event-rules/${ruleId.data}`, eventRuleSchema, {
            method: 'PATCH',
            body: body.data,
        });
    } catch (error) {
        const state = stateFromApiError(error);
        return { ok: false, message: state.message ?? 'Não foi possível salvar o aviso.' };
    }
    revalidatePath('/meu-perfil');
    return { ok: true };
}

/** Templates de WhatsApp que o aviso pode usar, conforme o evento. */
export async function loadEventTemplatesAction(event: EventKind): Promise<ReminderTemplate[]> {
    const parsed = eventKindSchema.parse(event);
    return apiFetch(`/company/event-rules/templates?event=${parsed}`, reminderTemplatesSchema);
}
