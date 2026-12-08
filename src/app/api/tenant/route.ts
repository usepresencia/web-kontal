import { apiFetch } from '@/lib/api/client';
import { myInvitationsSchema } from '@/lib/api/schemas/invitation';
import { tenantsSchema } from '@/lib/api/schemas/tenant';
import { NO_ENVIRONMENT_PATH } from '@/lib/auth/paths';
import { isSafeInternalPath } from '@/lib/auth/safe-redirect';
import { requireSession } from '@/lib/auth/session';
import { readTenantId, takeReturnPath, writeTenantId } from '@/lib/auth/session-cookies';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';

/**
 * Abre a empresa do usuário sem pedir escolha: usa a informada em `empresa` (a escolhida no auth),
 * senão a do cookie se ainda vale, senão a primeira ativa, e segue para a página pedida antes do
 * login ou para a home. Empresa informada sem acesso ativo, ou nenhuma ativa, leva à página de
 * empresa sem ambiente, ou aos convites pendentes quando não há empresa alguma.
 */
export async function GET(request: NextRequest): Promise<never> {
    await requireSession();
    const tenants = (await apiFetch('/auth/tenants', tenantsSchema, { tenant: false })).filter(
        tenant => tenant.isActive,
    );
    if (tenants.length === 0) {
        const invitations = await apiFetch('/invitations', myInvitationsSchema, { tenant: false });
        redirect(invitations.length > 0 ? '/convites' : NO_ENVIRONMENT_PATH);
    }
    const requested = request.nextUrl.searchParams.get('empresa');
    if (requested && !tenants.some(tenant => tenant.companyId === requested)) {
        redirect(NO_ENVIRONMENT_PATH);
    }
    const current = requested ?? (await readTenantId());
    const company = tenants.find(tenant => tenant.companyId === current) ?? tenants[0];
    await writeTenantId(company.companyId);
    const destination = await takeReturnPath();
    redirect(destination && isSafeInternalPath(destination) ? destination : '/home');
}
