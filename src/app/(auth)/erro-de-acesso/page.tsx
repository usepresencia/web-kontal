import { Button } from '@/lib/_components/ui/button';
import { LOGIN_PATH } from '@/lib/auth/paths';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Acesso', robots: { index: false } };

const INVALID_LOGIN = {
    title: 'Não foi possível entrar',
    message: 'O pedido de acesso expirou ou já foi usado.',
};

const UNAVAILABLE = {
    title: 'O Kontal está indisponível',
    message: 'Tente entrar novamente em instantes.',
};

export default async function AccessErrorPage({
    searchParams,
}: {
    searchParams: Promise<{ motivo?: string }>;
}) {
    const { title, message } =
        (await searchParams).motivo === 'indisponivel' ? UNAVAILABLE : INVALID_LOGIN;
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="max-w-md space-y-4 text-center">
                <h1 className="text-2xl font-bold">{title}</h1>
                <p className="text-muted-foreground">{message}</p>
                <Button asChild variant="save" size="action">
                    <a href={LOGIN_PATH}>Entrar de novo</a>
                </Button>
            </div>
        </main>
    );
}
