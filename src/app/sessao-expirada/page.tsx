import { Button } from '@/lib/_components/ui/button';
import { LOGIN_PATH } from '@/lib/auth/paths';
import type { Metadata } from 'next';
import { SessionExpiredRedirect } from './session-expired-redirect';

export const metadata: Metadata = { title: 'Sessão expirada', robots: { index: false } };

/** Reinicia o login sozinha, exceto quando a API recusou uma sessão válida. */
export default async function SessionExpiredPage({
    searchParams,
}: {
    searchParams: Promise<{ motivo?: string }>;
}) {
    const refused = (await searchParams).motivo === 'recusada';
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            {refused ? (
                <div className="max-w-md space-y-4 text-center">
                    <h1 className="text-2xl font-bold">Não foi possível validar seu acesso</h1>
                    <p className="text-muted-foreground">
                        Entre de novo. Se continuar, avise o suporte.
                    </p>
                    <Button asChild variant="save" size="action">
                        <a href={LOGIN_PATH}>Entrar de novo</a>
                    </Button>
                </div>
            ) : (
                <SessionExpiredRedirect />
            )}
        </main>
    );
}
