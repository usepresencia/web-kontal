import { previewInvitationAction } from '@/actions/invitation-claim';
import { cookieNames } from '@/lib/auth/cookie-options';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { InvitationClaim } from './_components/invitation-claim';

export const metadata: Metadata = { title: 'Convite', robots: { index: false } };

/** Página do link do convite: aberta sem login. */
export default async function InvitationLinkPage({
    params,
}: {
    params: Promise<{ token: string }>;
}) {
    const { token } = await params;
    const preview = await previewInvitationAction(token);
    const store = await cookies();
    const signedIn = !!store.get(cookieNames(process.env.NODE_ENV === 'production').token);
    return (
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-6 p-6 sm:p-8">
            <header>
                <h1 className="font-display text-2xl font-semibold">Convite para o Kontal</h1>
                <p className="text-muted-foreground mt-2 text-sm">
                    Aceite apenas empresas que você reconhece.
                </p>
            </header>
            {preview.ok ? (
                <InvitationClaim token={token} preview={preview.data} signedIn={signedIn} />
            ) : (
                <p className="bg-card rounded-2xl p-5 text-sm shadow-sm">
                    Este convite não vale mais. Peça um novo ao responsável pela empresa.
                </p>
            )}
        </main>
    );
}
