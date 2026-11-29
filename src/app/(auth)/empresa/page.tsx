import { BackToLogin } from '@/lib/_components/back-to-login';
import { apiFetch } from '@/lib/api/client';
import { myInvitationsSchema } from '@/lib/api/schemas/invitation';
import { tenantsSchema } from '@/lib/api/schemas/tenant';
import { requireSession } from '@/lib/auth/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CompanyList } from './_components/company-list';

export default async function SelectCompanyPage() {
    await requireSession();
    const tenants = (await apiFetch('/auth/tenants', tenantsSchema, { tenant: false })).filter(
        tenant => tenant.isActive,
    );

    const invitations = await apiFetch('/invitations', myInvitationsSchema, { tenant: false });
    if (tenants.length === 0 && invitations.length > 0) redirect('/convites');
    if (tenants.length === 0) {
        return (
            <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-8">
                <div className="w-full space-y-8">
                    <div className="text-center md:text-left">
                        <h1 className="text-foreground text-3xl font-bold tracking-tight">
                            Ops, tivemos um problema!
                        </h1>
                        <p className="text-muted-foreground mt-2 text-sm">
                            Sua conta não tem acesso a nenhum espaço. Entre em contato com o
                            administrador ou faça login com outra conta.
                        </p>
                    </div>
                    <BackToLogin />
                </div>
            </main>
        );
    }

    return (
        <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-8">
            <div className="w-full space-y-6">
                <header className="text-center md:text-left">
                    <h1 className="text-foreground text-3xl font-bold tracking-tight">
                        Entrar no seu espaço de trabalho
                    </h1>
                    <p className="text-muted-foreground mt-2 text-sm">Escolha seu ambiente</p>
                </header>
                {invitations.length > 0 && (
                    <Link
                        href="/convites"
                        className="bg-card block rounded-2xl p-4 text-center text-sm shadow-sm"
                    >
                        Você tem {invitations.length} convite(s) pendente(s). Ver convites
                    </Link>
                )}
                <CompanyList tenants={tenants} />
                <BackToLogin />
            </div>
        </main>
    );
}
