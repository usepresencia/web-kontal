'use server';
import { kontalApiUrl } from '@/lib/config/env';
import { z } from 'zod';

export type DescribeUnsubscribeResult = { ok: true; partyName: string } | { ok: false };

const tokenSchema = z
    .string()
    .max(600)
    .regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
const describeSchema = z.object({ partyName: z.string() });

const endpoint = (token: string) => `${kontalApiUrl()}/public/consent/unsubscribe/${token}`;

/** Nome da contraparte do link de descadastro, sem login; link inválido devolve `ok: false`. */
export async function describeUnsubscribeAction(token: string): Promise<DescribeUnsubscribeResult> {
    const parsed = tokenSchema.safeParse(token);
    if (!parsed.success) return { ok: false };
    try {
        const response = await fetch(endpoint(parsed.data), { cache: 'no-store' });
        if (!response.ok) return { ok: false };
        const body = describeSchema.safeParse(await response.json());
        return body.success ? { ok: true, partyName: body.data.partyName } : { ok: false };
    } catch {
        return { ok: false };
    }
}

/** Descadastra o e-mail da contraparte do link. */
export async function confirmUnsubscribeAction(token: string): Promise<{ ok: boolean }> {
    const parsed = tokenSchema.safeParse(token);
    if (!parsed.success) return { ok: false };
    try {
        const response = await fetch(endpoint(parsed.data), { method: 'POST', cache: 'no-store' });
        return { ok: response.ok };
    } catch {
        return { ok: false };
    }
}
