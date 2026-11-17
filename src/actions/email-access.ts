'use server';

import { createSessionAction, switchCompanyAction } from '@/actions/session';
import { isSafeInternalPath } from '@/lib/auth/safe-redirect';
import { kontalApiUrl } from '@/lib/config/env';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const responseSchema = z.object({
    idToken: z.string().min(1),
    companyId: z.uuid(),
    path: z.string(),
});

export async function startEmailSessionAction(
    token: string,
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
    const failed = {
        ok: false as const,
        message: 'Este link expirou ou já foi usado. Entre pelo login do Kontal.',
    };
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return failed;
    try {
        const response = await fetch(`${kontalApiUrl()}/public/email-access/session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
            cache: 'no-store',
        });
        if (!response.ok) return failed;
        const body = responseSchema.parse(await response.json());
        if (!isSafeInternalPath(body.path)) return failed;
        const session = await createSessionAction(body.idToken);
        if (!session.ok) return failed;
        const company = await switchCompanyAction(body.companyId);
        if (!company.ok) return failed;
        revalidatePath('/', 'layout');
        return { ok: true, path: body.path };
    } catch {
        return {
            ok: false,
            message: 'Não foi possível entrar agora. Tente acessar pelo login do Kontal.',
        };
    }
}
