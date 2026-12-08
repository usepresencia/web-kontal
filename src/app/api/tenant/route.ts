import { apiFetch } from '@/lib/api/client';
import { myInvitationsSchema } from '@/lib/api/schemas/invitation';
import { tenantsSchema } from '@/lib/api/schemas/tenant';
import { ACCESS_DENIED_PATH } from '@/lib/auth/paths';
import { isSafeInternalPath } from '@/lib/auth/safe-redirect';
import { requireSession } from '@/lib/auth/session';
import { readTenantId, takeReturnPath, writeTenantId } from '@/lib/auth/session-cookies';
import { redirect } from 'next/navigation';

/**
 * Abre a empresa do usuário sem pedir escolha: mantém a do cookie se ainda vale, senão usa a
 * primeira ativa, e segue para a página pedida antes do login ou para a home. Sem empresa ativa,
 * leva aos convites pendentes ou ao acesso negado.
 */
export async function GET(): Promise<never> {
    await requireSession();
    const tenants = (await apiFetch('/auth/tenants', tenantsSchema, { tenant: false })).filter(
        tenant => tenant.isActive,
    );
    if (tenants.length === 0) {
        const invitations = await apiFetch('/invitations', myInvitationsSchema, { tenant: false });
        redirect(invitations.length > 0 ? '/convites' : ACCESS_DENIED_PATH);
    }
    const current = await readTenantId();
    const company = tenants.find(tenant => tenant.companyId === current) ?? tenants[0];
    await writeTenantId(company.companyId);
    const destination = await takeReturnPath();
    redirect(destination && isSafeInternalPath(destination) ? destination : '/home');
}
