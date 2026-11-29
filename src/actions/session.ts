'use server';

import { apiFetch } from '@/lib/api/client';
import { tenantsSchema } from '@/lib/api/schemas/tenant';
import { readSessionId } from '@/lib/auth/current-session';
import { accessErrorPath } from '@/lib/auth/paths';
import { isSafeInternalPath } from '@/lib/auth/safe-redirect';
import { clearTenantId, takeReturnPath, writeTenantId } from '@/lib/auth/session-cookies';
import { webAuth } from '@/lib/auth/web-auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const MAX_COMPANY_ID_LENGTH = 64;

/** Confere que o usuário acessa a empresa ativa informada e a grava no cookie. */
async function activateCompany(companyId: string): Promise<boolean> {
    if (companyId.length === 0 || companyId.length > MAX_COMPANY_ID_LENGTH) return false;

    const tenants = await apiFetch('/auth/tenants', tenantsSchema, { tenant: false });
    if (!tenants.some(tenant => tenant.companyId === companyId && tenant.isActive)) return false;

    await writeTenantId(companyId);
    return true;
}

/** Define a empresa ativa que o usuário acessa e abre a página pedida antes do login, ou a home. */
export async function selectCompanyAction(companyId: string): Promise<{ ok: false }> {
    if (!(await activateCompany(companyId))) return { ok: false };
    const destination = await takeReturnPath();
    redirect(destination && isSafeInternalPath(destination) ? destination : '/home');
}

/** Troca a empresa ativa sem sair da tela atual; o cliente recarrega a página em seguida. */
export async function switchCompanyAction(companyId: string): Promise<{ ok: boolean }> {
    return { ok: await activateCompany(companyId) };
}

/** Encerra a sessão do Kontal e leva ao logout do auth. */
export async function logoutAction(): Promise<void> {
    let finished;
    try {
        finished = await webAuth().logout(await readSessionId());
    } catch (error) {
        console.error(`Falha ao sair: ${(error as Error).name}`);
        redirect(accessErrorPath('indisponivel'));
    }
    const { cookie, url } = finished;
    (await cookies()).set(cookie.name, cookie.value, cookie.options);
    await clearTenantId();
    redirect(url);
}
