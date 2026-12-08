import { TENANT_ACTIVATION_PATH } from '@/lib/auth/paths';
import { readTenantId } from '@/lib/auth/session-cookies';
import { redirect } from 'next/navigation';

export default async function RootPage() {
    redirect((await readTenantId()) ? '/home' : TENANT_ACTIVATION_PATH);
}
