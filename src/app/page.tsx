import { tenantActivationPath } from '@/lib/auth/paths';
import { readTenantId } from '@/lib/auth/session-cookies';
import { redirect } from 'next/navigation';

/** Abre a home; com `empresa` na URL, abre antes essa empresa, a escolhida no auth. */
export default async function RootPage({
    searchParams,
}: {
    searchParams: Promise<{ empresa?: string }>;
}) {
    const { empresa } = await searchParams;
    if (empresa) redirect(tenantActivationPath(empresa));
    redirect((await readTenantId()) ? '/home' : tenantActivationPath());
}
