import { apiFetch } from '@/lib/api/client';
import { myInvitationsSchema } from '@/lib/api/schemas/invitation';
import { requireSession } from '@/lib/auth/session';
import Link from 'next/link';
import { BackToLogin } from '../empresa/_components/back-to-login';
import { InvitationList } from './_components/invitation-list';

export default async function InvitationsPage() {
    const user = await requireSession();
    const invitations = await apiFetch('/invitations', myInvitationsSchema, { tenant: false });
    return (
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-6 p-6 sm:p-8">
            <header>
                <h1 className="font-display text-2xl font-semibold">Seus convites</h1>
                <p className="text-muted-foreground mt-2 text-sm break-words">
                    Convites recebidos por {user.email}. Aceite apenas empresas que você reconhece.
                </p>
            </header>
            {invitations.length ? (
                <InvitationList invitations={invitations} />
            ) : (
                <p className="bg-card rounded-2xl p-5 text-sm shadow-sm">
                    Você não tem convites pendentes.
                </p>
            )}
            <Link href="/empresa" className="text-muted-foreground text-center text-sm underline">
                Escolher uma empresa
            </Link>
            <BackToLogin />
        </main>
    );
}
