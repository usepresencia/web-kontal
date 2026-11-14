'use server';
import {
    asaasMethodSchema,
    payChoiceSchema,
    payLinkSchema,
    type PayLink,
} from '@/lib/api/schemas/asaas';
import { kontalApiUrl } from '@/lib/config/env';
import { z } from 'zod';

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,100}$/);
const UNAVAILABLE: PayLink = { state: 'UNAVAILABLE' };

const endpoint = (token: string, suffix = '') => `${kontalApiUrl()}/public/pay/${token}${suffix}`;
const isWebAddress = (value: string) => {
    try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
        return false;
    }
};

/** Estado do link de pagamento, sem login; qualquer problema vira "indisponível". */
export async function resolvePayLinkAction(token: string): Promise<PayLink> {
    const parsed = tokenSchema.safeParse(token);
    if (!parsed.success) return UNAVAILABLE;
    try {
        const response = await fetch(endpoint(parsed.data), { cache: 'no-store' });
        if (!response.ok) return UNAVAILABLE;
        const body = payLinkSchema.safeParse(await response.json());
        return body.success ? body.data : UNAVAILABLE;
    } catch {
        return UNAVAILABLE;
    }
}

/** Fixa o meio escolhido pelo cliente e devolve o endereço de pagamento. */
export async function choosePayMethodAction(
    token: string,
    method: z.input<typeof asaasMethodSchema>,
): Promise<{ ok: true; url: string } | { ok: false }> {
    const parsedToken = tokenSchema.safeParse(token);
    const parsedMethod = asaasMethodSchema.safeParse(method);
    if (!parsedToken.success || !parsedMethod.success) return { ok: false };
    try {
        const response = await fetch(endpoint(parsedToken.data, '/method'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ method: parsedMethod.data }),
            cache: 'no-store',
        });
        if (!response.ok) return { ok: false };
        const body = payChoiceSchema.safeParse(await response.json());
        return body.success && isWebAddress(body.data.url)
            ? { ok: true, url: body.data.url }
            : { ok: false };
    } catch {
        return { ok: false };
    }
}
